import { useMemo, useState } from 'react';
import { BLOCS } from '../../sim/rail/blocs';
import { inNation } from '../../sim/rail/era';
import { PARTIES } from '../../sim/rail/parties';
import { everyPolitician, LEVELS, NO_SEARCH, searchPoliticians, titleOf, type Found, type PolSearch } from '../../sim/rail/politicianSearch';
import { politicianFaces } from '../../sim/rail/politicians';
import { CONGRESS } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { Help } from './Icons';
import { PolTile } from './Politicians';
import type { Selection } from './selection';

/** Tiles shown at first, and how many more each time. */
const FIRST = 8;
const MORE = 24;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const titleCase = (s: string) => s.replace(/\b(?!(?:of|the|and|for)\b)[a-z]/g, (c) => c.toUpperCase());
const SORTS: readonly { id: PolSearch['sort']; label: string }[] = [
  { id: 'warm', label: 'Friendliest First' }, { id: 'cold', label: 'Least Friendly First' }, { id: 'state', label: 'By State' }, { id: 'name', label: 'A to Z' },
];

type Filter = 'state' | 'title' | 'level' | 'party' | 'bloc' | 'temper';
interface Choice { id: string; label: string }

/** What there is to choose from, of the men there are. */
function choices(all: readonly Found[]): Record<Filter, Choice[]> {
  const some = (of: (f: Found) => string | undefined) => [...new Set(all.map(of).filter((x): x is string => !!x))];
  // As the states rank them, with the national body's leaders and the bosses after.
  const titles = [...new Set([...all].sort((a, b) => Number(a.body === CONGRESS) - Number(b.body === CONGRESS)).map((f) => titleOf(f.p)))];
  const levels = new Set(all.map((f) => f.standing.level));
  return {
    state: some((f) => f.body).map((id) => ({ id, label: cap(id) })),
    title: [...titles.filter((t) => t !== 'Boss'), ...titles.filter((t) => t === 'Boss')].map((id) => ({ id, label: titleCase(id) })),
    level: LEVELS.filter((l) => levels.has(l.id)),
    party: some((f) => f.p.party).map((id) => ({ id, label: PARTIES[id]?.name ?? id })).sort((a, b) => a.label.localeCompare(b.label)),
    bloc: some((f) => f.p.bloc).map((id) => ({ id, label: titleCase(BLOCS[id as keyof typeof BLOCS].plural) })).sort((a, b) => a.label.localeCompare(b.label)),
    temper: ['venal', 'ambitious', 'principled'].filter((t) => all.some((f) => f.p.temper === t)).map((id) => ({ id, label: cap(id) })),
  };
}

/** Every politician on the map in one place: find him by name, state, title or how he stands with you, and act on him as on his state's page. */
export function PoliticianFinder({ game, act, onSelect }: { game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void }) {
  const [search, setSearch] = useState<PolSearch>(NO_SEARCH);
  const [shown, setShown] = useState(FIRST);
  // The man open, and his place in the list: he keeps it when what you do to him would move him or take him off it.
  const [open, setOpen] = useState<{ key: string; at: number } | null>(null);
  const all = useMemo(() => everyPolitician(game), [game]);
  if (!all.length) return null;
  const id = (f: Found) => `${f.body}|${f.p.key}`;
  const list = searchPoliticians(all, search);
  const kept = open && all.find((f) => id(f) === open.key);
  const placed = kept ? list.filter((f) => id(f) !== open.key) : list;
  if (kept) placed.splice(open.at, 0, kept);
  const seen = placed.slice(0, shown);
  const faces = Object.fromEntries([...new Set(seen.map((f) => f.body))].map((b) => [b, politicianFaces(game, b)]));
  const change = (next: Partial<PolSearch>) => { setSearch({ ...search, ...next }); setShown(FIRST); setOpen(null); };
  const from = choices(all);
  const state = inNation(game.scenarioId, 'State', 'House', 'Government', 'Prefecture');
  const pick = (k: Filter, any: string, tip: string) => (from[k].length > 1 || search[k]) && (
    <select key={k} className={search[k] ? 'set' : ''} aria-label={any.replace('Any ', '')} data-tip={tip} value={search[k]} onChange={(e) => change({ [k]: e.target.value })}>
      <option value="">{any}</option>
      {from[k].map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      {search[k] && !from[k].some((c) => c.id === search[k]) && <option value={search[k]}>{LEVELS.find((l) => l.id === search[k])?.label ?? cap(search[k])}</option>}
    </select>
  );
  const clear = JSON.stringify({ ...search, sort: NO_SEARCH.sort }) === JSON.stringify(NO_SEARCH);
  return (
    <section className="panel politician-finder">
      <h2>Politicians<Help topic="politicians" /></h2>
      <div className="pol-find" role="search" aria-label="Find a politician">
        <input type="search" placeholder="Find a name" aria-label="Find a politician by name, town or title" value={search.find} onChange={(e) => change({ find: e.target.value })} />
        {pick('state', `Any ${state}`, 'Where he sits')}
        {pick('title', 'Any Title', 'His office')}
        {pick('level', 'Any Standing', 'How he stands with you')}
        {pick('party', 'Any Party', 'His party')}
        {pick('bloc', 'Any Bloc', 'Whom he votes with')}
        {pick('temper', 'Any Nature', 'Venal men take money, ambitious men follow the public, principled men are not for sale')}
        <select aria-label="Order" data-tip="The order they are listed in" value={search.sort} onChange={(e) => change({ sort: e.target.value as PolSearch['sort'] })}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>
      <div className="pol-found">
        <span className="quiet small" aria-live="polite">{list.length === all.length ? `${all.length} men` : `${list.length} of ${all.length} men`}</span>
        <button type="button" className="secondary small" disabled={clear} onClick={() => change({ ...NO_SEARCH, sort: search.sort })}>Clear Filters</button>
      </div>
      <div className="pol-tiles" role="group" aria-label="Politicians found">
        {seen.map((f, at) => (
          <PolTile key={id(f)} game={game} act={act} body={f.body} p={f.p} standing={f.standing} face={faces[f.body]?.[f.p.key]?.portrait}
            on={open?.key === id(f)} toggle={() => setOpen(open?.key === id(f) ? null : { key: id(f), at })} sheet="pol-found-sheet" onState={() => onSelect({ kind: 'state', id: f.body })} />
        ))}
      </div>
      {placed.length === 0 && <p className="quiet small">Nobody fits.</p>}
      {placed.length > shown && <button type="button" className="secondary small" onClick={() => setShown(shown + MORE)}>Show More</button>}
    </section>
  );
}
