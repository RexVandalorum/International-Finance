import { startingHome } from './personal';
import type { PaintedPortrait } from './portraitDesign';
import type { StudioRecipe } from '../../../scripts/portrait-studio/pe4/studio.mjs';
import type { Difficulty } from './difficulty';
import { PLAYER } from './control';
import { worldOf, type RailGameState } from './railGame';
import { BARON_TRAITS, MAX_TRAITS, TRAIT_IDS, type TraitId } from './traits';
import type { Baron } from './types';
import type { SandboxOptions } from './sandbox';
import { applyBackground, BACKGROUND_IDS, type BackgroundId } from './backgrounds';
import { onMapCities } from './edgeTowns';
import { BARON_UPBRINGING, cleanUpbringing, type Upbringing } from './upbringing';
import { baronFx } from './baronFx';
import type { ShippingLine } from './shipping';

// Who you are: one of the barons of history, taking over his roads, his
// shares and his fortune, or a man of your own making with the traits you
// choose and a face to go with them.

export type Hair = 'bald' | 'short' | 'parted' | 'wild';
export type HairColor = 'black' | 'brown' | 'red' | 'grey' | 'white';
export type Whiskers = 'none' | 'mustache' | 'muttonchops' | 'full' | 'goatee' | 'chincurtain';
export type Hat = 'none' | 'top' | 'bowler';
export type Collar = 'cravat' | 'bowtie';

export interface Portrait {
  face: 0 | 1 | 2;
  skin: 0 | 1 | 2;
  hair: Hair;
  hairColor: HairColor;
  whiskers: Whiskers;
  hat: Hat;
  collar: Collar;
  /** A versioned painted likeness; optional for all existing saves. */
  painted?: PaintedPortrait;
  /** PE5: calibrated original-art recipe. Painted remains the legacy fallback. */
  studio?: StudioRecipe;
  /** The fine work of a sitter of your own: features, colours and the light. */
  tune?: PortraitTune;
  /** A photograph, in place of the drawn face. */
  photo?: PortraitPhoto;
  /** A period photograph from the game's gallery, by its id, in place of the drawn face. */
  sitter?: string;
  /** How the photograph is printed. */
  print?: PortraitPrint;
}

/** How a portrait is printed: its tone, an oval mount, and which way the sitter faces. */
export interface PortraitPrint {
  /** 0 a cool silver print, 1 warm albumen. */
  tone?: number;
  oval?: boolean;
  /** Turned to face the other way. */
  mirror?: boolean;
}

/** Each feature from -1 to 1, 0 the usual; colours as #rrggbb. */
export interface PortraitTune {
  faceWidth?: number;
  faceLength?: number;
  jaw?: number;
  chin?: number;
  eyeSize?: number;
  eyeSpacing?: number;
  browHeight?: number;
  browWeight?: number;
  noseLength?: number;
  noseWidth?: number;
  mouthWidth?: number;
  lips?: number;
  /** Lines of age, 0 to 1. */
  lines?: number;
  skin?: string;
  hair?: string;
  eyes?: string;
  coat?: string;
  backdrop?: string;
  /** The side the light falls from. */
  light?: 'left' | 'right';
}

/** A photograph, and how it sits in the frame. */
export interface PortraitPhoto {
  /** A small image as a data URI or same-site URL. */
  src: string;
  /** 1 fills the frame; more comes in closer. */
  zoom: number;
  /** Shift in the frame, -1 to 1. */
  x: number;
  y: number;
}

export const HAIRS: Hair[] = ['bald', 'short', 'parted', 'wild'];
export const HAIR_COLORS: HairColor[] = ['black', 'brown', 'red', 'grey', 'white'];
export const WHISKERS: Whiskers[] = ['none', 'mustache', 'muttonchops', 'full', 'goatee', 'chincurtain'];
export const HATS: Hat[] = ['none', 'top', 'bowler'];
export const COLLARS: Collar[] = ['cravat', 'bowtie'];

export const DEFAULT_PORTRAIT: Portrait = { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' };


/** Likenesses of the barons, as near as the kit allows. */
export const BARON_PORTRAITS: Record<string, Portrait> = {
  vanderbilt: { face: 1, skin: 0, hair: 'wild', hairColor: 'white', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  richmond: { face: 2, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  drew: { face: 0, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'none', hat: 'top', collar: 'cravat' },
  thomson: { face: 2, skin: 0, hair: 'parted', hairColor: 'grey', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  garrett: { face: 2, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'chincurtain', hat: 'none', collar: 'bowtie' },
  lockwood: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  forbes: { face: 0, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  gould: { face: 0, skin: 0, hair: 'short', hairColor: 'black', whiskers: 'full', hat: 'none', collar: 'bowtie' },
  fisk: { face: 2, skin: 1, hair: 'parted', hairColor: 'brown', whiskers: 'mustache', hat: 'none', collar: 'bowtie' },
  scott: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'mustache', hat: 'none', collar: 'cravat' },
  'wh-vanderbilt': { face: 2, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  // The Railway Mania.
  hudson: { face: 2, skin: 1, hair: 'short', hairColor: 'brown', whiskers: 'none', hat: 'none', collar: 'cravat' },
  glyn: { face: 0, skin: 0, hair: 'parted', hairColor: 'grey', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  moss: { face: 1, skin: 1, hair: 'bald', hairColor: 'white', whiskers: 'none', hat: 'none', collar: 'cravat' },
  russell: { face: 0, skin: 0, hair: 'parted', hairColor: 'grey', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  chaplin: { face: 2, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'muttonchops', hat: 'top', collar: 'cravat' },
  pease: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'none', hat: 'none', collar: 'cravat' },
  peto: { face: 1, skin: 0, hair: 'wild', hairColor: 'brown', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  denison: { face: 0, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  // Railroad Fever.
  lanier: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'none', hat: 'none', collar: 'cravat' },
  fletcher: { face: 1, skin: 0, hair: 'short', hairColor: 'brown', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  fowler: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat' },
  hartpence: { face: 2, skin: 1, hair: 'wild', hairColor: 'brown', whiskers: 'muttonchops', hat: 'top', collar: 'cravat' },
  // The Gateway to Chicago.
  ogden: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  litchfield: { face: 2, skin: 1, hair: 'short', hairColor: 'white', whiskers: 'none', hat: 'top', collar: 'cravat' },
  // The New York Central.
  corning: { face: 1, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'none', hat: 'none', collar: 'cravat' },
  sage: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'none', hat: 'none', collar: 'bowtie' },
  ramsdell: { face: 2, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  schuyler: { face: 0, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'muttonchops', hat: 'top', collar: 'cravat' },
  // The Reconstruction South.
  mahone: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  guthrie: { face: 2, skin: 1, hair: 'short', hairColor: 'white', whiskers: 'none', hat: 'none', collar: 'cravat' },
  kimball: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'mustache', hat: 'none', collar: 'bowtie' },
  swepson: { face: 1, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'full', hat: 'none', collar: 'cravat' },
  littlefield: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  stanton: { face: 2, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'muttonchops', hat: 'top', collar: 'cravat' },
  sloss: { face: 1, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'full', hat: 'none', collar: 'cravat' },
  huntington: { face: 2, skin: 1, hair: 'bald', hairColor: 'white', whiskers: 'full', hat: 'none', collar: 'cravat' },
  'joe-brown': { face: 0, skin: 1, hair: 'parted', hairColor: 'grey', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  plant: { face: 1, skin: 0, hair: 'short', hairColor: 'white', whiskers: 'full', hat: 'none', collar: 'cravat' },
  'milton-smith': { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  flagler: { face: 1, skin: 0, hair: 'short', hairColor: 'white', whiskers: 'mustache', hat: 'none', collar: 'cravat' },
  inman: { face: 0, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'mustache', hat: 'none', collar: 'bowtie' },
  morgan: { face: 2, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'mustache', hat: 'none', collar: 'cravat' },
  // The German states.
  hansemann: { face: 0, skin: 0, hair: 'parted', hairColor: 'grey', whiskers: 'none', hat: 'none', collar: 'cravat' },
  mevissen: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  harkort: { face: 2, skin: 1, hair: 'short', hairColor: 'white', whiskers: 'none', hat: 'none', collar: 'cravat' },
  borsig: { face: 1, skin: 1, hair: 'short', hairColor: 'brown', whiskers: 'chincurtain', hat: 'none', collar: 'cravat' },
  krupp: { face: 0, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'full', hat: 'none', collar: 'bowtie' },
  bleichroder: { face: 2, skin: 0, hair: 'parted', hairColor: 'black', whiskers: 'muttonchops', hat: 'none', collar: 'cravat' },
  strousberg: { face: 1, skin: 0, hair: 'short', hairColor: 'black', whiskers: 'full', hat: 'none', collar: 'bowtie' },
  adolph: { face: 0, skin: 0, hair: 'short', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  kirdorf: { face: 2, skin: 0, hair: 'short', hairColor: 'grey', whiskers: 'full', hat: 'none', collar: 'cravat' },
  thyssen: { face: 1, skin: 1, hair: 'short', hairColor: 'grey', whiskers: 'full', hat: 'none', collar: 'bowtie' },
  siemens: { face: 0, skin: 0, hair: 'short', hairColor: 'brown', whiskers: 'full', hat: 'none', collar: 'cravat' },
  gwinner: { face: 1, skin: 0, hair: 'parted', hairColor: 'brown', whiskers: 'mustache', hat: 'none', collar: 'cravat' },
  stinnes: { face: 0, skin: 0, hair: 'short', hairColor: 'black', whiskers: 'full', hat: 'none', collar: 'bowtie' },
  furstenberg: { face: 2, skin: 0, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'cravat' },
  // Japan. Painted sitters stand in until their own portraits are made.
  shibusawa: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '34', backdrop: 'library', framing: 'bust', mirror: false, fabric: 'charcoal', ornament: 'none' } },
  iwasaki: { face: 1, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'bowtie', painted: { version: 2, sitter: '15', backdrop: 'walnut', framing: 'bust', mirror: false, fabric: 'original', ornament: 'none' } },
  yanosuke: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '05', backdrop: 'boardroom', framing: 'bust', mirror: true, fabric: 'slate', ornament: 'none' } },
  yasuda: { face: 2, skin: 1, hair: 'parted', hairColor: 'grey', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '27', backdrop: 'olive', framing: 'bust', mirror: false, fabric: 'warm', ornament: 'none' } },
  fujita: { face: 1, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '15', backdrop: 'works', framing: 'close', mirror: true, fabric: 'charcoal', ornament: 'none' } },
  matsumoto: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'bowtie', painted: { version: 2, sitter: '05', backdrop: 'slate', framing: 'bust', mirror: false, fabric: 'warm', ornament: 'none' } },
  amamiya: { face: 2, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '15', backdrop: 'slate', framing: 'bust', mirror: false, fabric: 'slate', ornament: 'none' } },
  imamura: { face: 1, skin: 1, hair: 'parted', hairColor: 'grey', whiskers: 'mustache', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '27', backdrop: 'boardroom', framing: 'close', mirror: true, fabric: 'charcoal', ornament: 'none' } },
  nakamigawa: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'bowtie', painted: { version: 2, sitter: '34', backdrop: 'works', framing: 'close', mirror: true, fabric: 'warm', ornament: 'none' } },
  nezu: { face: 2, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '05', backdrop: 'olive', framing: 'close', mirror: true, fabric: 'original', ornament: 'none' } },
  koyata: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '34', backdrop: 'boardroom', framing: 'close', mirror: true, fabric: 'slate', ornament: 'none' } },
  kobayashi: { face: 2, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'bowtie', painted: { version: 2, sitter: '05', backdrop: 'library', framing: 'bust', mirror: false, fabric: 'slate', ornament: 'none' } },
  momosuke: { face: 1, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '15', backdrop: 'olive', framing: 'bust', mirror: true, fabric: 'warm', ornament: 'none' } },
  tsutsumi: { face: 0, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '34', backdrop: 'slate', framing: 'bust', mirror: false, fabric: 'original', ornament: 'none' } },
  ayukawa: { face: 1, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '05', backdrop: 'walnut', framing: 'close', mirror: true, fabric: 'charcoal', ornament: 'none' } },
  goto: { face: 2, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'none', hat: 'none', collar: 'cravat', painted: { version: 2, sitter: '05', backdrop: 'walnut', framing: 'close', mirror: false, fabric: 'charcoal', ornament: 'none' } },
  sengoku: { face: 1, skin: 1, hair: 'parted', hairColor: 'black', whiskers: 'mustache', hat: 'none', collar: 'bowtie', painted: { version: 2, sitter: '34', backdrop: 'walnut', framing: 'bust', mirror: false, fabric: 'slate', ornament: 'none' } },
};

/** Wives and children of the barons you can play, where the record is clear. */
export const BARON_FAMILIES: Record<string, { spouse?: string; children: { name: string; born: number; daughter?: true }[] }> = {
  vanderbilt: { spouse: 'Sophia Johnson Vanderbilt', children: [{ name: 'Phebe Jane', born: 1814, daughter: true }, { name: 'William Henry', born: 1821 }, { name: 'Cornelius Jeremiah', born: 1830 }] },
  richmond: { spouse: 'Mary Elizabeth Mead', children: [] },
  drew: { spouse: 'Roxanna Mead', children: [] },
  thomson: { spouse: 'Lavinia Frances Smith', children: [] },
  garrett: { spouse: 'Rachel Ann Harrison', children: [{ name: 'Robert', born: 1847 }, { name: 'T. Harrison', born: 1849 }, { name: 'Mary Elizabeth', born: 1854, daughter: true }] },
  lockwood: { children: [] },
  forbes: { spouse: 'Sarah Swain Hathaway', children: [{ name: 'William Hathaway', born: 1840 }] },
  hudson: { spouse: 'Elizabeth Nicholson', children: [] },
  glyn: { spouse: 'Marianne Grenfell', children: [{ name: 'George Grenfell', born: 1824 }] },
  pease: { spouse: 'Emma Gurney', children: [{ name: 'Joseph Whitwell', born: 1828 }] },
  peto: { spouse: 'Sarah Ainsworth Kelk', children: [{ name: 'Henry', born: 1840 }] },
  moss: { children: [] },
  russell: { children: [] },
  chaplin: { children: [] },
  corning: { spouse: 'Harriet Weld Corning', children: [{ name: 'Erastus Jr.', born: 1827 }] },
  ogden: { children: [] },
  litchfield: { children: [] },
  sage: { spouse: 'Maria Winne Sage', children: [] },
  ramsdell: { spouse: 'Frances Powell Ramsdell', children: [] },
  schuyler: { children: [] },
  hansemann: { spouse: 'Fanny Fremerey', children: [{ name: 'Adolph', born: 1826 }, { name: 'Gustav', born: 1829 }] },
  mevissen: { children: [] },
  harkort: { spouse: 'Auguste Mohl', children: [] },
  borsig: { spouse: 'Louise Praschl', children: [{ name: 'Albert', born: 1829 }] },
  shibusawa: { spouse: 'Chiyo', children: [{ name: 'Utako', born: 1863, daughter: true }, { name: 'Kotoko', born: 1870, daughter: true }, { name: 'Tokuji', born: 1872 }] },
  iwasaki: { spouse: 'Kise', children: [{ name: 'Hisaya', born: 1865 }, { name: 'Haruji', born: 1870, daughter: true }] },
  yasuda: { spouse: 'Fusako', children: [{ name: 'Teru', born: 1875, daughter: true }, { name: 'Zennosuke', born: 1879 }] },
  fujita: { children: [{ name: 'Heitaro', born: 1869 }] },
  matsumoto: { children: [] },
};

/** Where each baron lived. */
export const BARON_HOMES: Record<string, string> = {
  vanderbilt: 'new-york', richmond: 'buffalo', drew: 'new-york', thomson: 'philadelphia', garrett: 'baltimore', lockwood: 'new-york', forbes: 'new-york',
  corning: 'albany', sage: 'troy', ramsdell: 'newburgh', schuyler: 'new-york',
  hudson: 'york', glyn: 'london', moss: 'liverpool', russell: 'reading', chaplin: 'london', pease: 'darlington', peto: 'london', denison: 'london',
  lanier: 'madison', fletcher: 'indianapolis', fowler: 'lafayette', hartpence: 'lawrenceburg', ogden: 'chicago', litchfield: 'detroit',
  mahone: 'petersburg', guthrie: 'louisville', kimball: 'atlanta', swepson: 'raleigh', littlefield: 'raleigh', stanton: 'chattanooga', sloss: 'nashville',
  huntington: 'richmond-va', 'joe-brown': 'atlanta', plant: 'savannah', 'milton-smith': 'louisville', flagler: 'st-augustine', inman: 'baltimore', morgan: 'baltimore', scott: 'philadelphia',
  hansemann: 'aachen', mevissen: 'cologne', harkort: 'hagen', borsig: 'berlin', krupp: 'essen', bleichroder: 'berlin', strousberg: 'berlin', adolph: 'berlin',
  kirdorf: 'essen', thyssen: 'duisburg', siemens: 'berlin', gwinner: 'berlin', stinnes: 'essen', furstenberg: 'berlin',
  shibusawa: 'jp-tokyo', iwasaki: 'jp-tokyo', yanosuke: 'jp-tokyo', yasuda: 'jp-tokyo', fujita: 'jp-osaka', matsumoto: 'jp-osaka', amamiya: 'jp-yokohama', imamura: 'jp-tokyo', nakamigawa: 'jp-kobe', nezu: 'jp-tokyo', sengoku: 'jp-moji',
};

/** Where a baron lives on a map that leaves his own city off it. */
const HOMES_BY_SCENARIO: Record<string, Record<string, string>> = {
  'gateway-1847': { corning: 'east-central', thomson: 'east-pennsylvania', forbes: 'detroit', lanier: 'madison' },
  'south-1865': { thomson: 'baltimore', scott: 'baltimore' },
};

export interface PlayerProfile {
  name: string;
  born: number;
  /** The baron of history you play, if any. */
  baron?: string;
  traits: TraitId[];
  portrait: Portrait;
  /** Where your money came from, for a baron of your own making. */
  background?: BackgroundId;
  /** How you were raised. */
  upbringing?: Upbringing;
}

export interface NewGameOptions {
  /** Play as this baron, with his roads, shares and money. */
  baron?: string;
  name?: string;
  born?: number;
  traits?: TraitId[];
  portrait?: Portrait;
  /** Where your money came from. */
  background?: BackgroundId;
  /** How you were raised. */
  upbringing?: Upbringing;
  /** City you live in. */
  home?: string;
  /** How hard the game plays. */
  difficulty?: Difficulty;
  /** You grow old, die and leave the house to an heir. */
  oldAge?: boolean;
  /** Rules of your own choosing, in place of the scenario's. */
  sandbox?: SandboxOptions;
}

/** Barons you can play: those at work when the game opens. */
export function playableBarons(barons: Baron[]): Baron[] {
  return barons.filter((b) => !b.arrives && !b.heirOf && BARON_TRAITS[b.id]);
}

/** The largest city on the map, where a man of no fixed home is taken to live. */
function biggestCity(state: RailGameState): string {
  let best = '';
  let pop = -1;
  for (const c of onMapCities(worldOf(state).network.cities.values())) if (c.population > pop) { best = c.id; pop = c.population; }
  return best;
}

/** Set up who you are. Mutates a fresh game. */
export function applyPlayer(state: RailGameState, barons: Baron[], opts: NewGameOptions, year?: number): void {
  const b = opts.baron ? playableBarons(barons).find((x) => x.id === opts.baron) : undefined;
  if (b) {
    state.playingAs = b.id;
    for (const [id, c] of Object.entries(state.companies)) {
      if (c.controller === b.id) c.controller = PLAYER;
      const held = c.stakes[b.id];
      if (held) {
        delete c.stakes[b.id];
        state.holdings[id] = (state.holdings[id] ?? 0) + held;
      }
    }
    // His boats come with him, on maps where he has them.
    const lines = state.otherLines?.filter((l) => l.baron === b.id);
    if (lines?.length) {
      state.otherLines = state.otherLines!.filter((l) => l.baron !== b.id);
      state.shippingLines = [...(state.shippingLines ?? []), ...lines.map(({ block, owner: _o, baron: _b, ...l }): ShippingLine => ({ ...l, mine: block ?? 0, cost: Math.round((l.capital * (block ?? 0)) / Math.max(1, l.shares ?? 1)) }))];
    }
    // His own fortune, as his profile shows it: not that plus the newcomer's purse.
    state.cash = state.baronCash[b.id] ?? 0;
    state.baronCash[b.id] = 0;
    state.player = { name: b.name, born: b.born, baron: b.id, traits: BARON_TRAITS[b.id] ?? [], portrait: BARON_PORTRAITS[b.id] ?? DEFAULT_PORTRAIT, ...(BARON_UPBRINGING[b.id] ? { upbringing: { ...BARON_UPBRINGING[b.id] } } : {}) };
    const fam = BARON_FAMILIES[b.id];
    // The shares he starts with count as bought at today's price.
    state.shareBasis = Object.fromEntries(Object.entries(state.holdings).filter(([, n]) => n > 0).map(([id, n]) => [id, { shares: n, cost: n * (state.companies[id]?.price ?? 0) }]));
    const home = HOMES_BY_SCENARIO[state.scenarioId]?.[b.id] ?? BARON_HOMES[b.id];
    state.personal = { home: home && worldOf(state).network.cities.has(home) ? home : biggestCity(state), standing: 30, base: 25, owned: { [startingHome(state.cash)]: true }, children: (fam?.children ?? []).map((c) => ({ ...c })), ...(fam?.spouse ? { spouse: { name: fam.spouse, match: 'love' as const } } : {}) };
    raisedStanding(state);
    return;
  }
  const traits = [...new Set(opts.traits ?? [])].filter((t) => TRAIT_IDS.includes(t)).slice(0, MAX_TRAITS);
  const upbringing = cleanUpbringing(opts.upbringing);
  state.player = { name: opts.name?.trim().slice(0, 40) || 'You', born: opts.born ?? 1830, traits, portrait: opts.portrait ?? DEFAULT_PORTRAIT, ...(upbringing ? { upbringing } : {}) };
  state.personal = { home: opts.home && worldOf(state).network.cities.has(opts.home) ? opts.home : biggestCity(state), standing: 0, owned: {}, children: [] };
  if (opts.background && BACKGROUND_IDS.includes(opts.background)) applyBackground(state, opts.background, year);
  // A home you can keep up on what you start with.
  state.personal.owned = { [startingHome(state.cash)]: true };
  raisedStanding(state);
}

/** The standing in society a good upbringing starts you with. Mutates the state. */
function raisedStanding(state: RailGameState): void {
  const up = baronFx(state, 'standing');
  const p = state.personal;
  if (!up || !p) return;
  p.standing = Math.min(100, p.standing + up);
  p.base = Math.min(100, (p.base ?? 0) + up);
}
