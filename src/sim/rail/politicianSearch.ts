import type { RailGameState } from './railGame';
import type { BlocId } from './blocs';
import type { Temper } from './charters';
import { politiciansIn, standingOf, type Politician, type Standing, type StandingLevel } from './politicians';
import { CONGRESS, LEGISLATURES } from './politics';

// Everyone who counts in every legislature on the map, in one list to search:
// the same men, titles and standings as on each state's own page.

export interface Found {
  body: string;
  p: Politician;
  standing: Standing;
}

export type PolSort = 'warm' | 'cold' | 'state' | 'name';

export interface PolSearch {
  find: string;
  state: string;
  title: string;
  level: StandingLevel | '';
  party: string;
  bloc: BlocId | '';
  temper: Temper | '';
  sort: PolSort;
}

export const NO_SEARCH: PolSearch = { find: '', state: '', title: '', level: '', party: '', bloc: '', temper: '', sort: 'warm' };

/** How a man stands with you, the warmest first. */
export const LEVELS: readonly { id: StandingLevel; label: string }[] = [
  { id: 'yours', label: 'Yours' },
  { id: 'owes', label: 'Owes You' },
  { id: 'word', label: 'Has Your Word' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'friendly', label: 'Friendly' },
  { id: 'open', label: 'Undecided' },
  { id: 'hostile', label: 'Hostile' },
  { id: 'rival', label: "A Rival's Man" },
  { id: 'grudge', label: 'Bears a Grudge' },
];
const RANK = Object.fromEntries(LEVELS.map((l, i) => [l.id, i])) as Record<StandingLevel, number>;

/** All bosses are one title, whatever each man's machine is called. */
export const titleOf = (p: Politician) => (p.kind === 'boss' ? 'Boss' : p.title);

/** Every politician in the game, the national body first and then the states from A to Z. */
export function everyPolitician(state: RailGameState): Found[] {
  return Object.keys(state.legislatures ?? {}).filter((b) => LEGISLATURES[b])
    .sort((a, b) => Number(b === CONGRESS) - Number(a === CONGRESS) || a.localeCompare(b))
    .flatMap((body) => politiciansIn(state, body).map((p) => ({ body, p, standing: standingOf(state, body, p) })));
}

/** Without accents or case, so that a name can be typed plainly. */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The men who fit every filter, in the order asked. */
export function searchPoliticians(all: readonly Found[], s: PolSearch): Found[] {
  const words = plain(s.find).split(/\s+/).filter(Boolean);
  const out = all.filter(({ body, p, standing }) => {
    if (s.state && body !== s.state) return false;
    if (s.title && titleOf(p) !== s.title) return false;
    if (s.level && standing.level !== s.level) return false;
    if (s.party && p.party !== s.party) return false;
    if (s.bloc && p.bloc !== s.bloc) return false;
    if (s.temper && p.temper !== s.temper) return false;
    if (!words.length) return true;
    const text = plain(`${p.name} ${p.title} ${body} ${p.home ?? ''} ${standing.word}`);
    return words.every((w) => text.includes(w));
  });
  if (s.sort === 'name') return out.sort((a, b) => a.p.name.localeCompare(b.p.name));
  if (s.sort === 'state') return out;
  const way = s.sort === 'warm' ? 1 : -1;
  return out.sort((a, b) => way * (RANK[a.standing.level] - RANK[b.standing.level]));
}
