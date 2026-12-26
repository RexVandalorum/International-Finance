import type { Fx } from './baronFx';
import { eraOf, nationOf, type Nation } from './era';
import type { PlayerProfile } from './player';

// How the baron was raised, before he made a dollar. Two choices, his
// schooling and his family, each with a small edge and a small cost, read
// through the same table as his background and his traits. A boy with private
// tutors grows up at ease in society and ill at ease with working men; a boy
// with no schooling at all is shrewd on the Street and signs papers he cannot
// properly read.

export type SchoolingId = 'tutors' | 'college' | 'cadet' | 'townSchool' | 'apprenticed' | 'none';
export type FamilyId = 'oldFamily' | 'merchant' | 'clergy' | 'farm' | 'craft' | 'immigrant';

export interface Upbringing {
  schooling?: SchoolingId;
  family?: FamilyId;
}

export interface UpbringingChoice {
  /** The name as each country has it; a choice a country lacks is not offered there. */
  label: Partial<Record<Nation, string>>;
  fx: Fx;
}

const all = (s: string) => ({ us: s, gb: s, de: s, jp: s });

export const SCHOOLING: Record<SchoolingId, UpbringingChoice> = {
  tutors: { label: all('Private Tutors'), fx: { standing: 5, loanRate: -0.0025, strike: 1.15 } },
  college: { label: { us: 'Academy or College', gb: 'Public School', de: 'Gymnasium', jp: 'Keio or the University' }, fx: { charter: 0.05, lobby: 1.05, household: 1.1 } },
  cadet: { label: { de: 'Cadet School', jp: 'Military Academy' }, fx: { standing: 3, lobby: 1.1, running: 1.01 } },
  townSchool: { label: { us: 'Town School Until 10', gb: 'Village School Until 10', de: 'Town School Until 10', jp: 'Temple School Until 10' }, fx: { running: 0.99, loanLimit: 0.95 } },
  apprenticed: { label: all('Apprenticed at 12'), fx: { build: 0.97, bond: 0.0025 } },
  none: { label: all('No Formal Schooling'), fx: { tradeEdge: 0.001, legal: 1.15 } },
};

export const FAMILY: Record<FamilyId, UpbringingChoice> = {
  oldFamily: { label: { us: 'Old Family', gb: 'Landed Family', de: 'Noble House', jp: 'Samurai House' }, fx: { standing: 5, bond: -0.0025, fade: 0.9 } },
  merchant: { label: all('Merchant House'), fx: { loanLimit: 1.1, household: 1.05 } },
  clergy: { label: { us: "Minister's Family", gb: "Parson's Family", de: "Pastor's Family", jp: "Priest's Family" }, fx: { loyalty: 0.02, darkNotoriety: 1.15 } },
  farm: { label: { us: 'Farm Family', gb: 'Farm Family', de: 'Peasant Farm', jp: 'Farm Family' }, fx: { running: 0.99, lobby: 1.05, loanLimit: 0.95 } },
  craft: { label: all("Craftsman's Family"), fx: { build: 0.98, strike: 0.9, loyalty: -0.01 } },
  immigrant: { label: { us: 'Immigrant Parents' }, fx: { strike: 0.85, lobby: 0.95 } },
};

const nation = (): Nation => nationOf(eraOf());

/** The schooling choices this country offers. */
export const schoolingIds = () => (Object.keys(SCHOOLING) as SchoolingId[]).filter((k) => SCHOOLING[k].label[nation()]);
/** The family choices this country offers. */
export const familyIds = () => (Object.keys(FAMILY) as FamilyId[]).filter((k) => FAMILY[k].label[nation()]);

export const schoolingLabel = (id: SchoolingId) => SCHOOLING[id].label[nation()] ?? SCHOOLING[id].label.us ?? Object.values(SCHOOLING[id].label)[0]!;
export const familyLabel = (id: FamilyId) => FAMILY[id].label[nation()] ?? FAMILY[id].label.us ?? Object.values(FAMILY[id].label)[0]!;

/** The effects of how the baron was raised. */
export function upbringingFx(p: Pick<PlayerProfile, 'upbringing'>): Fx[] {
  const u = p.upbringing;
  if (!u) return [];
  return [u.schooling && SCHOOLING[u.schooling]?.fx, u.family && FAMILY[u.family]?.fx].filter((x): x is Fx => !!x);
}

/** An upbringing as chosen on the New Game screen, kept to what this country offers. */
export function cleanUpbringing(u: Upbringing | undefined): Upbringing | undefined {
  if (!u) return undefined;
  const out: Upbringing = {};
  if (u.schooling && schoolingIds().includes(u.schooling)) out.schooling = u.schooling;
  if (u.family && familyIds().includes(u.family)) out.family = u.family;
  return out.schooling || out.family ? out : undefined;
}

/**
 * How the barons of history were raised, as far as the record goes. Where it
 * is silent the choice is left out rather than guessed.
 */
export const BARON_UPBRINGING: Record<string, Upbringing> = {
  shibusawa: { schooling: 'tutors', family: 'farm' },
  iwasaki: { schooling: 'tutors', family: 'oldFamily' },
  yanosuke: { schooling: 'college', family: 'oldFamily' },
  yasuda: { schooling: 'townSchool', family: 'farm' },
  amamiya: { schooling: 'townSchool', family: 'farm' },
  nakamigawa: { schooling: 'college', family: 'oldFamily' },
  matsumoto: { schooling: 'apprenticed', family: 'farm' },
  fujita: { family: 'merchant' },
  imamura: { schooling: 'apprenticed', family: 'farm' },
  nezu: { schooling: 'tutors', family: 'merchant' },
  sengoku: { schooling: 'college', family: 'oldFamily' },
  vanderbilt: { schooling: 'townSchool', family: 'farm' },
  richmond: { schooling: 'townSchool', family: 'merchant' },
  drew: { schooling: 'none', family: 'farm' },
  thomson: { schooling: 'tutors' },
  garrett: { schooling: 'college', family: 'merchant' },
  lockwood: { schooling: 'townSchool' },
  forbes: { schooling: 'college', family: 'merchant' },
  gould: { schooling: 'college', family: 'farm' },
  fisk: { schooling: 'townSchool' },
  scott: { schooling: 'townSchool' },
  hudson: { schooling: 'apprenticed', family: 'farm' },
  glyn: { schooling: 'college', family: 'merchant' },
  russell: { family: 'oldFamily' },
  chaplin: { family: 'craft' },
  pease: { family: 'merchant' },
  peto: { schooling: 'apprenticed', family: 'farm' },
  denison: { schooling: 'college', family: 'oldFamily' },
  'wh-vanderbilt': { schooling: 'college', family: 'merchant' },
  lanier: { schooling: 'college' },
  fletcher: { schooling: 'college', family: 'farm' },
  ogden: { schooling: 'townSchool' },
  corning: { schooling: 'apprenticed' },
  sage: { schooling: 'apprenticed', family: 'farm' },
  schuyler: { family: 'oldFamily' },
  mahone: { schooling: 'college' },
  guthrie: { schooling: 'college' },
  kimball: { schooling: 'apprenticed' },
  sloss: { schooling: 'apprenticed', family: 'immigrant' },
  huntington: { schooling: 'townSchool', family: 'farm' },
  'joe-brown': { schooling: 'college', family: 'farm' },
  plant: { schooling: 'townSchool', family: 'farm' },
  'milton-smith': { schooling: 'townSchool', family: 'farm' },
  flagler: { schooling: 'townSchool', family: 'clergy' },
  inman: { schooling: 'townSchool' },
  morgan: { schooling: 'college', family: 'merchant' },
  hansemann: { schooling: 'apprenticed', family: 'clergy' },
  mevissen: { schooling: 'apprenticed', family: 'merchant' },
  harkort: { schooling: 'apprenticed', family: 'merchant' },
  borsig: { schooling: 'apprenticed', family: 'craft' },
  krupp: { schooling: 'townSchool', family: 'craft' },
  bleichroder: { schooling: 'apprenticed', family: 'merchant' },
  strousberg: { schooling: 'apprenticed', family: 'merchant' },
  adolph: { family: 'merchant' },
  kirdorf: { schooling: 'apprenticed', family: 'merchant' },
  thyssen: { schooling: 'college', family: 'merchant' },
  siemens: { schooling: 'college' },
  gwinner: { schooling: 'apprenticed' },
  stinnes: { schooling: 'apprenticed', family: 'merchant' },
  furstenberg: { schooling: 'apprenticed', family: 'merchant' },
};

/** The upbringing in words, schooling first. */
export function upbringingLabels(u: Upbringing | undefined): string[] {
  if (!u) return [];
  return [u.schooling && schoolingLabel(u.schooling), u.family && familyLabel(u.family)].filter((x): x is string => !!x);
}
