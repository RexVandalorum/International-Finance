import { JAPANESE_TITLES } from './japanesePolitics';
import { isElectric } from './electricRoads';
import { hasAct } from './idleActs';
import { GERMAN_OFFICIALS, GERMAN_TITLES } from './germanPolitics';
import { priced } from './prices';
import { charterTrait } from './traits';
import type { Rng } from '../rng';
import type { Project } from './building';
import { PLAYER } from './control';
import { charterOddsPenalty } from './darkArts';
import { effectiveMood, LEGISLATURES } from './politics';
import { isGateway, isBritain, isPacific, isSouth, onEra, refill, inNation, isGermany, isWorldMap, isJapan } from './era';
import { worldMap } from './worldMaps';
import { officialName } from './worldMaps/officials';
import { hash } from './executives';
import { SOUTH_OFFICIALS } from './south';
import { WEST_OFFICIALS } from './west';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { offence, warrantIn } from './legal';
import { leaveFor, wantedLine } from './wantedLines';
import { noteMoney, polKey } from './politicians';
import { charterPull, noteDeed } from './politicalMemory';
import { markup, noteSpend } from './backlash';

// Charters by state. A railroad chartered in a state may build anywhere in
// it; crossing into a new state takes that state's charter. A charter takes
// a few months, during which rivals fight it and you work the officials, or
// pay a lobbyist to. Charters are seldom refused outright: a weak case is
// held over for hearings, then passed with costly conditions.

export type Temper = 'venal' | 'ambitious' | 'principled';
export type Office = 'governor' | 'speaker' | 'chairman';

export interface Official {
  id: string;
  state: string;
  office: Office;
  name: string;
  temper: Temper;
  /** His party, once an election has chosen him. */
  party?: string;
}

export const OFFICE_TITLE: Record<Office, string> = {
  governor: 'Governor',
  speaker: 'Speaker of the House',
  chairman: 'Chairman, Railroad Committee',
};

/** Share of the legislature's price each office asks for a bribe. */
const OFFICE_PRICE: Record<Office, number> = { governor: 0.6, speaker: 0.4, chairman: 0.25 };

const people: [string, [string, Temper], [string, Temper], [string, Temper]][] = [
  ['New York', ['Ezra Whitcomb', 'ambitious'], ['Horace Van Wyck', 'venal'], ['Silas Burrell', 'venal']],
  ['Pennsylvania', ['Josiah Hartley Moore', 'ambitious'], ['Amos Kittredge', 'venal'], ['Daniel Rupp', 'ambitious']],
  ['Maryland', ['Thomas Calvert Hale', 'principled'], ['Ambrose Ridgely', 'ambitious'], ['Peregrine Lusby', 'venal']],
  ['New Jersey', ['Garret Voorhees', 'ambitious'], ['Aaron Stockton Ogden', 'venal'], ['Jacob Van Syckel', 'venal']],
  ['Delaware', ['Caesar Rodney Bayard', 'principled'], ['Eleazar Ponder', 'ambitious'], ['Whitely Cannon', 'venal']],
  ['West Virginia', ['Nathaniel Boggess', 'principled'], ['Jesse Vandal', 'venal'], ['Lemuel Hite', 'ambitious']],
  ['Ohio', ['Rutherford Glenn', 'principled'], ['Cyrus Hambleton', 'ambitious'], ['Erastus Pugh', 'venal']],
  ['Indiana', ['Oliver Pratt', 'ambitious'], ['Lucius Barbour', 'venal'], ['Wendell Shanks', 'venal']],
  ['Michigan', ['Henry Crane', 'principled'], ['Zachariah Ferris', 'ambitious'], ['Bela Cole', 'venal']],
  ['Illinois', ['Richard Ashby', 'ambitious'], ['Augustus Prentiss', 'venal'], ['Elihu Tandy', 'principled']],
  ['Missouri', ['Thomas Fenwick', 'ambitious'], ['Absalom Cheatham', 'venal'], ['Calvin Mudd', 'venal']],
  ['Massachusetts', ['Josiah Endicott', 'principled'], ['Caleb Thayer', 'ambitious'], ['Ebenezer Loring', 'principled']],
  ['Connecticut', ['Hezekiah Trumbull', 'ambitious'], ['Asa Wadsworth', 'venal'], ['Gideon Hale', 'principled']],
  ['Rhode Island', ['Nehemiah Arnold', 'ambitious'], ['Stukely Brown', 'venal'], ['Obadiah Greene', 'venal']],
  ['New Hampshire', ['Jeremiah Batchelder', 'principled'], ['Moses Hoyt', 'ambitious'], ['Ichabod Sanborn', 'venal']],
  ['Maine', ['Hannibal Coburn', 'principled'], ['Reuel Chadbourne', 'ambitious'], ['Lot Pillsbury', 'venal']],
  ['Vermont', ['Erastus Page', 'principled'], ['Hiland Smalley', 'ambitious'], ['Zadock Thrall', 'venal']],
  ['Virginia', ['Francis Lewis', 'ambitious'], ['Beverley Carrington', 'venal'], ['Littleton Ruffin', 'ambitious']],
  ['Kentucky', ['Thomas Clay', 'ambitious'], ['Lazarus Hardin', 'venal'], ['Garrett Shelby', 'venal']],
  ['Wisconsin', ['Lucius Hall', 'principled'], ['Halbert Paine', 'ambitious'], ['Ole Thorsen', 'venal']],
  ['Canada', ['Sir Narcisse Bédard', 'ambitious'], ['Hector Lafleur', 'venal'], ['Alexander Ross', 'ambitious']],
];

const officialsFrom = (list: typeof people): Official[] => list.flatMap(([state, ...offices]) =>
  (['governor', 'speaker', 'chairman'] as const).map((office, i) => ({
    id: `${state.toLowerCase().replace(/\s+/g, '-')}-${office}`,
    state,
    office,
    name: offices[i]![0],
    temper: offices[i]![1],
  })),
);

export const OFFICIALS: Official[] = officialsFrom(people);

// The men a railway bill has to get past at Westminster. Invented, as the American ones are.
const westminster: typeof people = [
  ['England', ['Sir Hartley Pembroke', 'ambitious'], ['Mr. Josiah Ormerod', 'venal'], ['Colonel Augustus Thring', 'venal']],
  ['Wales', ['Sir Rhys Vaughan', 'principled'], ['Mr. Morgan Pryce', 'ambitious'], ['Mr. Evan Bevan', 'venal']],
  ['Scotland', ['Lord Glenarvon', 'ambitious'], ['Mr. Duncan Lockhart', 'principled'], ['Mr. Archibald Mure', 'venal']],
];

const AMERICAN_OFFICIALS = [...OFFICIALS];
const BRITISH_OFFICIALS = officialsFrom(westminster);
const WESTERN_OFFICIALS = officialsFrom([...people.filter(([st]) => ['Illinois', 'Wisconsin', 'Missouri'].includes(st)), ...WEST_OFFICIALS]);
// The Gateway to Chicago adds the new state of Iowa to the old Northwest's.
const GATEWAY_OFFICIALS = [...AMERICAN_OFFICIALS, ...officialsFrom(WEST_OFFICIALS.filter(([st]) => st === 'Iowa'))];
const SOUTH_OFFICERS = [...AMERICAN_OFFICIALS, ...officialsFrom(SOUTH_OFFICIALS)];
const COURTLY_OFFICIALS = officialsFrom(GERMAN_OFFICIALS);
const AMERICAN_TITLES = { ...OFFICE_TITLE };
const BRITISH_TITLES: Record<Office, string> = {
  governor: 'Board of Trade',
  speaker: 'Chairman of Ways and Means',
  chairman: 'Committee chairman',
};

const WORLD_TITLES: Record<Office, string> = { governor: 'Governor', speaker: 'President of the Chamber', chairman: 'Chairman, Railroad Committee' };
const TEMPERS: Temper[] = ['ambitious', 'venal', 'principled', 'venal'];
/** Three men for every state of a world map, the same in every game. */
function worldOfficials(id: string): Official[] {
  const draw = (key: string) => hash(`${id}|official|${key}`);
  return officialsFrom(Object.keys(worldMap(id)!.states).map((state) => {
    const taken = new Set<string>();
    const man = (post: string): [string, Temper] => {
      let name = '';
      for (let i = 0; !name || taken.has(name); i++) name = officialName(id, state, draw(`${state}|${post}|${i}`));
      taken.add(name);
      return [name, TEMPERS[Math.floor(draw(`${state}|${post}|temper`) * TEMPERS.length)]!];
    };
    return [state, man('governor'), man('speaker'), man('chairman')];
  }));
}

onEra((id) => {
  refill(OFFICIALS, worldMap(id) ? worldOfficials(id) : isBritain(id) ? BRITISH_OFFICIALS : isGermany(id) ? COURTLY_OFFICIALS : isPacific(id) ? WESTERN_OFFICIALS : isGateway(id) ? GATEWAY_OFFICIALS : isSouth(id) ? SOUTH_OFFICERS : AMERICAN_OFFICIALS);
  refill(OFFICE_TITLE, isWorldMap(id) ? WORLD_TITLES : inNation(id, AMERICAN_TITLES, BRITISH_TITLES, GERMAN_TITLES, JAPANESE_TITLES));
});

/** The officials now in office in a state, after any elections. */
export function officialsOf(stateName: string, state?: RailGameState): Official[] {
  return OFFICIALS.filter((o) => o.state === stateName).map((o) => officialNow(o, state));
}

function officialNow(o: Official, state?: RailGameState): Official {
  const now = state?.officeholders?.[o.id];
  return now ? { ...o, ...now } : o;
}

export function officialById(state: RailGameState, id: string): Official | undefined {
  const o = OFFICIALS.find((x) => x.id === id);
  return o ? officialNow(o, state) : undefined;
}

export function officialPrice(state: Pick<RailGameState, 'priceDrift' | 'backlash'>, o: Official): number {
  return priced(state, Math.round(((LEGISLATURES[o.state]?.price ?? 50_000) * OFFICE_PRICE[o.office] * markup(state, o.state)) / 1000) * 1000);
}

/** The capital has no legislature of its own: Congress governs it, and a road needs no state charter to enter. */
export const FEDERAL_DISTRICT = 'District of Columbia';

/** States where a railroad may build: those it holds charters in, and those it already runs in. */
export function charteredStates(state: RailGameState, railroad: string): Set<string> {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const out = new Set(state.charters?.[railroad] ?? []);
  for (const s of rr?.segments ?? []) for (const c of [s.from, s.to]) out.add(network.cities.get(c)?.state ?? '');
  out.delete('');
  out.delete(FEDERAL_DISTRICT);
  return out;
}

/** States a line from one city to another would need new charters in. */
export function chartersNeeded(state: RailGameState, railroad: string, from: string, to: string): string[] {
  const { network } = worldOf(state);
  const have = charteredStates(state, railroad);
  const want = [...new Set([from, to].map((c) => network.cities.get(c)?.state ?? ''))].filter((s) => s && s !== FEDERAL_DISTRICT);
  // In Britain every line wants an Act of its own, wherever the company already runs.
  if (isBritain(state.scenarioId)) return hasAct(state, railroad, from, to) ? [] : want;
  return want.filter((s) => !have.has(s));
}

/** What a German government with a railroad of its own takes off a private road's chance of a concession. */
const JEALOUSY = 0.45;

/** Whether a government keeps its railroads to itself: it runs one, and has not yet changed its mind. Bavaria let private capital in from 1856, with the Eastern Railroad. */
export function jealous(state: RailGameState, st: string): boolean {
  if (!isGermany(state.scenarioId) || st === 'Prussia' || st === 'Saxony') return false;
  if (st === 'Bavaria' && state.year - (state.sandbox?.shift ?? 0) >= 1856) return false;
  return Object.values(state.companies).some((c) => c.crown === st);
}

/** What the Railway Bureau's word takes off the chance of a line beside one of the state's own. */
const BESIDE_STATE = 1.2;
/** What the Diet's leave for one of the lines of the law of 1892 adds. */
const WITH_LEAVE = 0.8;

/** Whether the Japanese government's own trains already run between the two ends of a line, and it would rather nobody else's did. */
export function besideState(state: RailGameState, p: Pick<Project, 'from' | 'to'> & { railroad?: string }): boolean {
  // An electric road is a streetcar under another law, and may go where it likes.
  if (!isJapan(state.scenarioId) || (p.railroad && isElectric(state, p.railroad))) return false;
  const { network } = worldOf(state);
  return Object.entries(state.companies).some(([id, c]) => {
    if (!c.crown) return false;
    const segs = network.railroads.get(id)?.segments ?? [];
    const seen = new Set([p.from]);
    for (let grew = true; grew;) {
      grew = false;
      for (const s of segs) if (seen.has(s.from) !== seen.has(s.to)) { seen.add(s.from).add(s.to); grew = true; }
    }
    return seen.has(p.to);
  });
}

/** How the charter stands before the legislature: above 0 it passes. */
export function charterSupport(state: RailGameState, p: Project): number {
  const mine = (p.owner ?? PLAYER) === PLAYER;
  const states = p.states?.length ? p.states : [];
  let s = 0.3;
  for (const st of states) s += (effectiveMood(state, st) * 0.3) / states.length;
  if (states.some((st) => (state.legislatures?.[st]?.bought ?? 0) > 0)) s += mine ? 1 : -1;
  if (p.bribed === 'pass') s += 0.8;
  if (p.bribed === 'block') s -= 0.9;
  if (p.contested) s -= 0.35;
  s -= states.filter((st) => jealous(state, st)).length * (JEALOUSY / Math.max(1, states.length));
  if (besideState(state, p)) s -= BESIDE_STATE;
  // The governors do not argue with an act of the Diet.
  if (leaveFor(state, wantedLine(p.from, p.to)?.id ?? '')?.road === p.railroad) s += WITH_LEAVE;
  s += (p.support ?? 0) - (p.opposition ?? 0);
  if (mine) s -= charterOddsPenalty(state) - charterTrait(state) - charterPull(state, states);
  if (mine && states.some((st) => warrantIn(state, st))) s -= 0.3;
  return s;
}

export function supportWord(s: number): string {
  if (s >= 0.6) return 'sure to pass';
  if (s >= 0.2) return 'likely to pass';
  if (s >= 0) return 'close';
  if (s >= -0.35) return 'in trouble, so expect hearings and conditions';
  return 'facing defeat';
}

export type CharterOutcome = 'granted' | 'conditions' | 'delayed' | 'denied';

/** The legislature votes. Mutates the project: a delay adds months, conditions add cost. */
export function voteCharter(state: RailGameState, p: Project, rng: Rng): CharterOutcome {
  const s = charterSupport(state, p) + (rng.next() - 0.5) * 0.3;
  if (s >= 0) return 'granted';
  if (!p.delayed) {
    p.delayed = true;
    p.monthsLeft = 2;
    return 'delayed';
  }
  if (s >= -0.35) {
    p.cost += Math.round((p.cost * Math.min(0.25, 0.1 - s * 0.4)) / 1000) * 1000;
    return 'conditions';
  }
  return 'denied';
}

/** Grant the charters a project was waiting on. */
export function grantCharters(state: RailGameState, p: Project): void {
  if (!p.states?.length) return;
  const list = ((state.charters ??= {})[p.railroad] ??= []);
  for (const s of p.states) if (!list.includes(s)) list.push(s);
}

// Working the officials yourself.

export type OfficialMove = 'lobby' | 'cajole' | 'bribe';

export const MOVE_LABEL: Record<OfficialMove, string> = { lobby: 'Lobby', cajole: 'Cajole', bribe: 'Bribe' };

/** What a move does on each temper: support gained, or lost if negative. */
const MOVE_EFFECT: Record<OfficialMove, Record<Temper, number>> = {
  lobby: { venal: 0.1, ambitious: 0.15, principled: 0.15 },
  cajole: { venal: 0.1, ambitious: 0.25, principled: 0.05 },
  bribe: { venal: 0.45, ambitious: 0.3, principled: -0.2 },
};

export const BRIBE_NOTORIETY = 4;
export const EXPOSED_NOTORIETY = 10;
/** Cajoling promises a depot or a spur in the official's district: it adds this share to the cost of the line. */
export const CAJOLE_COST = 0.03;

export function moveCost(state: Pick<RailGameState, 'priceDrift' | 'backlash'>, o: Official, move: OfficialMove): number {
  if (move === 'bribe') return officialPrice(state, o);
  if (move === 'lobby') return Math.round((officialPrice(state, o) * 0.25) / 1000) * 1000;
  return 0;
}

export function officialProblem(state: RailGameState, projectId: string, officialId: string, move: OfficialMove): string | null {
  const p = state.projects.find((x) => x.id === projectId);
  const o = officialById(state, officialId);
  if (!p || !o || (p.owner ?? PLAYER) !== PLAYER || p.stage !== 'charter') return 'No charter before that legislature.';
  if (!(p.states ?? []).includes(o.state)) return 'That official has no say in this charter.';
  if ((p.worked ?? []).includes(o.id)) return 'You have already seen to this one.';
  if (warrantIn(state, o.state)) return `There is a warrant for your arrest in ${o.state}.`;
  if (state.cash < moveCost(state, o, move)) return 'You do not have the cash.';
  return null;
}

/** Make a move on an official. Mutates the state; the caller checks officialProblem first. */
export function workOfficial(state: RailGameState, projectId: string, officialId: string, move: OfficialMove, news: RailNews[], rng?: Rng): void {
  const p = state.projects.find((x) => x.id === projectId)!;
  const o = officialById(state, officialId)!;
  const who = `${OFFICE_TITLE[o.office]} ${o.name}`;
  const paid = moveCost(state, o, move);
  state.cash -= paid;
  noteSpend(state, o.state, paid);
  (p.worked ??= []).push(o.id);
  const effect = MOVE_EFFECT[move][o.temper];
  p.support = (p.support ?? 0) + effect;
  if (move === 'cajole') {
    p.cost += Math.round((p.cost * CAJOLE_COST) / 1000) * 1000;
    noteDeed(state, polKey(o.id, o.name), 'favor');
  }
  if (move === 'bribe') {
    noteMoney(state, polKey(o.id, o.name), { what: 'For a charter', amount: paid, by: PLAYER, ...(effect < 0 ? { refused: true } : {}) });
    noteDeed(state, polKey(o.id, o.name), effect < 0 ? 'insulted' : 'paid');
    if (effect < 0) {
      state.notoriety = Math.min(100, state.notoriety + EXPOSED_NOTORIETY);
      news.push({ pop: 'bribery', kind: 'scandal', text: `${who} of ${o.state} refuses your envelope and reads the offer into the record. The papers have it by morning.` });
      if (rng) offence(state, rng, news, { states: [o.state], severity: 0.6, cause: 'attempted bribery' });
    } else {
      state.notoriety = Math.min(100, state.notoriety + BRIBE_NOTORIETY);
      news.push({ kind: 'politics', text: `${who} of ${o.state} pockets the money and promises his friends.` });
    }
  } else if (move === 'cajole') {
    news.push({ kind: 'politics', text: `${who} of ${o.state} will help, once the line promises a depot in his district.` });
  } else {
    news.push({ kind: 'politics', text: `You call on ${who} of ${o.state} and make the case for the line.` });
  }
}

/** The bought judges serve out their time. Mutates the state. */
export function judgesMonth(state: RailGameState): void {
  for (const [st, m] of Object.entries(state.judges ?? {})) {
    if (m <= 1) delete state.judges![st];
    else state.judges![st] = m - 1;
  }
  for (const l of Object.values(state.legislatures ?? {})) if ((l.stalled ?? 0) > 0) l.stalled! -= 1;
}
