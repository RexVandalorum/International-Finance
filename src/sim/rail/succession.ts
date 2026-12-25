import { nationOf, eraOf, isJapan } from './era';
import { coin } from './money';
import { DAUGHTERS, SONS } from './personal';
import { pickCatalogFace, portraitAgeAt, PORTRAIT_CATALOG, ANCESTRIES, type Ancestry } from './portraitCatalog';
import { drawOrigin, ORIGINS, scenarioStart, unitHash } from './peopleOrigins';
import { DEFAULT_PORTRAIT } from './player';
import { railNetWorth, type RailGameState, type RailNews } from './railGame';
import { TRAIT_IDS, type TraitId } from './traits';

// Old age, death and heirs. A game long enough to outlast a man passes his
// fortune to a son, a daughter's husband or an heir he adopts, and play goes
// on with him. Death duties and the other children's portions come off the
// ready money. A man who dies with no heir ends the game, as a shot does.
// Nothing here knows a country or a last year: any map, any length of game.

/** A child of the house. Daughters born before the game kept the mark are known by name. */
export interface Child {
  name: string;
  born: number;
  daughter?: true;
  adopted?: true;
}

/** A head of the house before you. */
export interface Forebear {
  name: string;
  born: number;
  died: number;
  /** What he left, before duties. */
  worth: number;
}

/** The age at which death becomes a real chance, and the one a year then. */
const FROM_AGE = 45;
const AT_SIXTY = 0.02;
/** Years for the odds to double. */
const DOUBLING = 8;
/** The most the odds reach in a year. */
const MOST = 0.6;
/** The youngest you may adopt an heir. */
export const ADOPT_AGE = 40;
/** What the other children take of the ready money between them, at most, and each. */
const PORTIONS = 0.2;
const PORTION = 0.05;
/** What the widow takes of the ready money. */
const DOWER = 0.1;

const FEMALE = /^(Mary|Phebe|Anna|Anne|Ann|Elizabeth|Eliza|Emma|Sarah|Jane|Julia|Louise|Louisa|Caroline|Charlotte|Florence|Emily|Margaret|Alice|Helen|Harriet|Victoria|Adelaide|Clara|Marie|Augusta|Amalie|Sophie|Bertha|Hedwig|Fanny|Ottilie|Frances|Martha|Lucy|Ellen|Kate|Catherine|Katharina|Frieda|Agnes|Lina|Hanna)\b/;

/** A number in [0, 1) that depends only on the key, well mixed: plain FNV barely moves between months. */
function hash(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Whether a child is a daughter. */
export function isDaughter(c: Child): boolean {
  return !!c.daughter || DAUGHTERS.includes(c.name) || FEMALE.test(c.name);
}

/** Whether old age and heirs are part of this game. Games saved before they were are left without them. */
export const agesOn = (state: RailGameState): boolean => !!state.oldAge && !!state.player;

/** Your age this year. */
export function ageOf(state: RailGameState): number {
  return state.year - (state.player?.born ?? state.year - 40);
}

/** The chance of dying within the year at an age. */
export function deathOdds(age: number): number {
  if (age < FROM_AGE) return 0.002;
  return Math.min(MOST, AT_SIXTY * Math.pow(2, (age - 60) / DOUBLING));
}

/** A key for a child: names repeat in families, so the year too. */
export const childKey = (c: Child): string => `${c.name}|${c.born}`;

/** In Japan the family name comes first. */
const inJapan = () => isJapan(eraOf());
const fullName = (given: string, surname: string) => (inJapan() ? `${surname} ${given}` : `${given} ${surname}`).trim();

/** The family surname: the last word of your name, or in Japan the first. */
export function surnameOf(state: RailGameState): string {
  const words = (state.player?.name ?? '').trim().split(/\s+/).filter((w) => !/^(Jr\.?|Sr\.?|II|III|IV)$/.test(w));
  return (inJapan() ? words[0] : words.at(-1)) ?? '';
}

/** Who inherits: the child you named, or the eldest son, then the eldest daughter. */
export function heirOf(state: RailGameState): Child | undefined {
  const kids = (state.personal?.children ?? []) as Child[];
  if (!kids.length) return undefined;
  const named = state.personal?.heir ? kids.find((c) => childKey(c) === state.personal!.heir) : undefined;
  if (named) return named;
  const eldest = (list: Child[]) => [...list].sort((a, b) => a.born - b.born)[0];
  return eldest(kids.filter((c) => !isDaughter(c))) ?? eldest(kids);
}

/** The share of an estate taken in duty on a great fortune, by country and year. Rough effective rates, not the top bracket. */
const DUTIES: Record<string, [number, number][]> = {
  us: [[1830, 0], [1898, 0.03], [1902, 0], [1916, 0.06], [1917, 0.15], [1926, 0.12], [1932, 0.3], [1934, 0.4], [1935, 0.5], [1941, 0.55]],
  gb: [[1830, 0.02], [1894, 0.06], [1909, 0.1], [1914, 0.15], [1919, 0.3], [1930, 0.4], [1939, 0.5]],
  // The law of 1906 spared children; the Republic's of 1919 did not.
  // From 1905, to pay for the war with Russia, and light on a son who keeps up the house.
  jp: [[1830, 0], [1905, 0.02], [1926, 0.05], [1938, 0.1], [1942, 0.15]],
  de: [[1830, 0], [1919, 0.1], [1925, 0.08], [1934, 0.1]],
};

export function estateDuty(nation: string, year: number): number {
  const t = DUTIES[nation];
  if (!t) return 0;
  let rate = 0;
  for (const [y, r] of t) if (y <= year) rate = r;
  return rate;
}

/** Why you cannot adopt an heir now, or null. */
export function adoptProblem(state: RailGameState): string | null {
  if (!agesOn(state)) return 'Old age is not part of this game.';
  if (state.finished) return 'The game is over.';
  if ((state.personal?.children ?? []).length) return 'You have children to inherit.';
  if (ageOf(state) < ADOPT_AGE) return `Families adopt an heir when there is no hope of one, from about ${ADOPT_AGE}.`;
  return null;
}

/** Take a young relation into the house as your heir. Mutates the state. */
export function adopt(state: RailGameState): void {
  const p = state.personal!;
  const roll = hash(`${state.seed}|adopt|${state.year}|${state.month}`);
  const name = SONS[Math.floor(roll * SONS.length)] ?? 'John';
  const born = state.year - 20 - Math.floor(hash(`${state.seed}|adopt-age|${state.year}`) * 9);
  p.children.push({ name, born, adopted: true } as Child);
  state.news.push({ kind: 'personal', text: `You adopt your nephew ${name}, ${state.year - born}, as your heir. He takes the name ${surnameOf(state)} and a desk in your office.` });
}

/** Name the child who inherits. Mutates the state. */
export function chooseHeir(state: RailGameState, key: string): boolean {
  const p = state.personal;
  if (!p || !p.children.some((c) => childKey(c) === key)) return false;
  p.heir = key;
  return true;
}

/** Each month, the chance that you die, and a word from your doctor as the years tell. Mutates the state. */
export function lifeMonth(state: RailGameState, news: RailNews[]): void {
  if (!agesOn(state) || state.finished) return;
  const age = ageOf(state);
  const odds = deathOdds(age);
  if (state.month === 1 && odds >= 0.05 && (state.warnedAge ?? 0) + 5 <= age) {
    state.warnedAge = age;
    const heir = heirOf(state);
    news.push({ kind: 'personal', text: `Your doctor listens to your chest a long time. At ${age} you have about one chance in ${Math.max(2, Math.round(1 / odds))} of not seeing another New Year. ${heir ? `${heir.name} would inherit.` : 'You have no heir. Adopt one, or the house ends with you.'}` });
  }
  const monthly = 1 - Math.pow(1 - odds, 1 / 12);
  if (hash(`${state.seed}|death|${state.year}|${state.month}`) < monthly) die(state, news, 'age');
}

/** You die. An heir takes your place, or the game ends. Mutates the state. */
export function die(state: RailGameState, news: RailNews[], cause: 'age' | 'shot'): void {
  const old = state.player!;
  const age = ageOf(state);
  const worth = Math.round(railNetWorth(state));
  const heir = heirOf(state);
  (state.lineage ??= []).push({ name: old.name, born: old.born, died: state.year, worth });
  if (!heir) {
    state.finished = true;
    if (cause === 'shot') state.shot = true;
    else state.died = true;
    if (cause === 'age') news.push({ kind: 'personal', text: `You die in your bed at ${age}. There is no heir, and the estate goes to the lawyers and the cousins.` });
    return;
  }
  const surname = surnameOf(state);
  const p = state.personal!;
  const cash0 = Math.max(0, state.cash);
  const duty = Math.round(Math.min(cash0 * 0.9, worth * estateDuty(nationOf(state.scenarioId), state.year)));
  state.cash -= duty;
  const others = p.children.filter((c) => c !== heir);
  const portions = Math.round(Math.max(0, state.cash) * Math.min(PORTIONS, PORTION * others.length));
  state.cash -= portions;
  const dower = p.spouse ? Math.round(Math.max(0, state.cash) * DOWER) : 0;
  state.cash -= dower;

  const daughter = isDaughter(heir) && !heir.adopted;
  const first = daughter ? SONS[Math.floor(hash(`${state.seed}|son-in-law|${state.year}`) * SONS.length)] ?? 'John' : heir.name;
  const born = daughter ? heir.born - 3 : heir.born;
  const name = fullName(first, surname);
  const kept = old.traits[0];
  const pool = TRAIT_IDS.filter((t) => t !== kept);
  const fresh = pool[Math.floor(hash(`${state.seed}|heir-trait|${state.year}|${name}`) * pool.length)]!;
  const traits = (kept ? [kept, fresh] : [fresh]) as TraitId[];
  const was = old.portrait?.painted?.sitter;
  const ancestry: Ancestry | undefined = was ? PORTRAIT_CATALOG.find((s) => s.id === was)?.ancestry : undefined;
  const origin = drawOrigin(state.scenarioId, scenarioStart(state.scenarioId), unitHash(`${state.seed}|${name}`));
  const ancestries = ancestry ? [ancestry] : ORIGINS[origin]?.faces ?? [...ANCESTRIES];
  const painted = pickCatalogFace(state.seed, `heir|${name}|${born}`, 'baron', { gender: 'male', age: portraitAgeAt(state.year, born), ancestries });
  state.player = { name, born, traits, portrait: { ...DEFAULT_PORTRAIT, ...(painted ? { painted } : {}) }, ...(old.background ? { background: old.background } : {}) };

  p.children = [];
  delete p.heir;
  delete p.refused;
  if (daughter) p.spouse = { name: fullName(heir.name, surname), match: 'love' };
  else delete p.spouse;
  p.standing = Math.round(p.standing * 0.85 * 10) / 10;
  state.notoriety = Math.round(state.notoriety * 0.4 * 10) / 10;
  if (state.legal) state.legal.warrants = [];
  delete state.office;
  delete state.candidacy;
  delete state.warnedAge;

  const how = cause === 'shot' ? `You die of the wound the next morning, at ${age}.` : `You die in your bed at ${age}.`;
  const who = daughter
    ? `Your daughter ${heir.name}'s husband, ${first}, takes the name ${surname} as the will asks and the house with it.`
    : heir.adopted ? `Your adopted heir ${heir.name}, ${state.year - heir.born}, takes your place.` : `Your ${isDaughter(heir) ? 'daughter' : 'son'} ${heir.name}, ${state.year - heir.born}, takes your place.`;
  const young = state.year - born < 21 ? ' Trustees sign for the estate until the heir comes of age, and the Street takes his measure.' : '';
  const costs = [duty ? `death duties of ${coin(duty)}` : '', portions ? `portions of ${coin(portions)} for the other children` : '', dower ? `${coin(dower)} for the widow` : ''].filter(Boolean);
  news.push({ pop: 'death', kind: 'personal', text: `${how} ${who}${young}${costs.length ? ` The executors pay ${costs.join(', ')}.` : ''} Your shares, roads and houses pass whole.` });
}
