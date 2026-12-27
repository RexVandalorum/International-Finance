import { BARON_UPBRINGING } from '../../sim/rail/upbringing';
import { useMemo, useState } from 'react';
import { buildNetwork, type Network } from '../../sim/rail/network';
import { BARON_PORTRAITS } from '../../sim/rail/player';
import { BARON_TRAITS } from '../../sim/rail/traits';
import type { RailScenario, Segment } from '../../sim/rail/types';
import { BIOGRAPHIES, type Biography } from './biographies';
import { EPISODES, FIGURES, ofScenario, RAIL_HISTORIES, type Episode, type RailHistory } from './history';
import { TraitChips, UpbringingChips } from './NewGame';
import { BaronPortrait, historicalBaronPainting, unresolvedBaronIdentity } from '../paint/BaronPortrait';
import { HISTORICAL_PHOTOS } from '../paint/photos';
import { RailMap } from './RailMap';
import { baronColor } from './selection';

// History: the men, and the roads. The same pages serve the opening menu and
// the Game menu.

type Life = Biography & { name: string; role?: string; inGame: boolean };

/** Lives of the barons in the game and of other railroad men, each with a place for a photograph. */
export function BiographyPages({ network }: { network: Network }) {
  const lives: Life[] = useMemo(() => [
    // A baron's own life, or failing that his life among the others of another age.
    ...network.scenario.barons.flatMap((x) => {
      const b = BIOGRAPHIES.find((y) => y.id === x.id) ?? FIGURES.find((y) => y.id === x.id);
      return b ? [{ ...b, name: x.name, inGame: true }] : [];
    }),
    ...FIGURES.filter((f) => ofScenario(f, network.scenario.id) && !network.scenario.barons.some((x) => x.id === f.id)).map((f) => ({ ...f, inGame: false })),
  ], [network]);
  const [pick, setPick] = useState(lives[0]?.id ?? '');
  const bio = lives.find((b) => b.id === pick) ?? lives[0];
  if (!bio) return <p className="quiet">No lives are written for this map yet.</p>;
  const initials = bio.name.split(' ').filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('');
  const index = (list: Life[]) => list.map((b) => (
    <button key={b.id} className={b.id === pick ? 'active' : ''} aria-current={b.id === pick} onClick={() => setPick(b.id)}>
      <span className="swatch" style={{ background: b.inGame ? baronColor(network, b.id) : 'var(--ink-soft)' }} />{b.name}
    </button>
  ));
  return (
    <div className="bio-layout">
      <nav className="bio-index" aria-label="Biographies">
        <p className="label">In the game</p>
        {index(lives.filter((b) => b.inGame))}
        <p className="label">Others of the age</p>
        {index(lives.filter((b) => !b.inGame))}
      </nav>
      <article className="bio">
        <div className="bio-head">
          <figure className="bio-photo">
            {!unresolvedBaronIdentity(bio.id, network.scenario.id) && (historicalBaronPainting(bio.id, network.scenario.id) || bio.photo || BARON_PORTRAITS[bio.id] || HISTORICAL_PHOTOS[bio.id]) ? <BaronPortrait scenarioId={network.scenario.id} id={bio.id} size={110} label={`Portrait of ${bio.name}`} /> : <div className="bio-photo-empty" aria-label="Photograph to come">{initials}</div>}
          </figure>
          <div>
            <h3>{bio.name}</h3>
            {bio.role && <p className="small quiet">{bio.role}</p>}
            {BARON_TRAITS[pick] && <TraitChips traits={BARON_TRAITS[pick]!} />}
            <UpbringingChips upbringing={BARON_UPBRINGING[pick]} />
            <p className="small"><strong>Born</strong> {bio.born}</p>
            <p className="small"><strong>Died</strong> {bio.died}</p>
            {bio.roads.length > 0 && <p className="small"><strong>Railroads</strong> {bio.roads.join(', ')}</p>}
          </div>
        </div>
        {bio.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        <h4>Accomplishments</h4>
        <ul>{bio.accomplishments.map((a, i) => <li key={i}>{a}</li>)}</ul>
        <h4>Scandals</h4>
        <ul>{bio.scandals.map((a, i) => <li key={i}>{a}</li>)}</ul>
      </article>
    </div>
  );
}

/** Rail miles between two cities, near enough: the great circle and a tenth more for the country in between. */
function milesBetween(scenario: RailScenario, a: string, b: string): number {
  const p = scenario.cities.find((c) => c.id === a);
  const q = scenario.cities.find((c) => c.id === b);
  if (!p || !q) return 0;
  const rad = Math.PI / 180;
  const h = Math.sin(((q.lat - p.lat) * rad) / 2) ** 2 + Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin(((q.lon - p.lon) * rad) / 2) ** 2;
  return Math.round(3959 * 2 * Math.asin(Math.sqrt(h)) * 1.12);
}

/** The map with one road on it, as far as it reached at a date. */
function eraNetwork(scenario: RailScenario, road: RailHistory, links: [string, string][]): { network: Network; miles: number } {
  const seen = new Set<string>();
  const segments: Segment[] = [];
  for (const [from, to] of links) {
    const key = [from, to].sort().join('~');
    if (seen.has(key) || !scenario.cities.some((c) => c.id === from) || !scenario.cities.some((c) => c.id === to)) continue;
    seen.add(key);
    segments.push({ from, to, miles: milesBetween(scenario, from, to) });
  }
  const network = buildNetwork({
    ...scenario,
    railroads: [{ id: road.id, name: road.name, short: road.name, gauge: 'standard', chartered: 0, control: '', stock: 0, bonds: 0, segments, blurb: '' }],
  });
  return { network, miles: segments.reduce((s, x) => s + x.miles, 0) };
}

/** Short histories of the great roads, each with its route at several dates. */
export function RailroadPages({ scenario }: { scenario: RailScenario }) {
  const histories = useMemo(() => RAIL_HISTORIES.filter((r) => ofScenario(r, scenario.id)), [scenario]);
  const [pick, setPick] = useState(histories[0]?.id ?? '');
  const road = histories.find((r) => r.id === pick) ?? histories[0];
  const [at, setAt] = useState(0);
  const era = road?.eras[Math.min(at, road.eras.length - 1)];
  const drawn = useMemo(() => road && era ? eraNetwork(scenario, road, era.links) : null, [scenario, road, era]);
  if (!road || !era || !drawn) return <p className="quiet">No railroad histories are written for this map yet.</p>;
  const { network, miles } = drawn;
  return (
    <div className="bio-layout">
      <nav className="bio-index" aria-label="Railroads">
        {histories.map((r) => (
          <button key={r.id} className={r.id === pick ? 'active' : ''} aria-current={r.id === pick} onClick={() => { setPick(r.id); setAt(0); }}>
            {r.name}
          </button>
        ))}
      </nav>
      <article className="bio rail-history">
        <h3>{road.name}</h3>
        <p className="small"><strong>Began</strong> {road.began}</p>
        <p className="small"><strong>Its men</strong> {road.people.join(', ')}</p>
        <div className="era-tabs segmented" role="tablist" aria-label="The road at a date">
          {road.eras.map((e, i) => <button key={e.year} role="tab" aria-selected={i === at} className={i === at ? 'active' : ''} onClick={() => setAt(i)}>{e.year}</button>)}
        </div>
        <figure className="era-map">
          <RailMap key={`${road.id}-${era.year}`} network={network} selection={null} route={null} onSelect={() => {}} year={era.year} controllers={{ [road.id]: 'player' }} resources={false} />
          <figcaption className="small"><strong>{era.year}: {era.title}.</strong> {era.note} About {miles.toLocaleString('en-US')} miles on this map, drawn city to city.</figcaption>
        </figure>
        {road.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        <h4>Milestones</h4>
        <dl className="milestones">
          {road.milestones.map(([y, t]) => <div key={y + t}><dt>{y}</dt><dd>{t}</dd></div>)}
        </dl>
      </article>
    </div>
  );
}

/** Episodes of the age, each a short history in its own right. */
export function EpisodePages({ episodes }: { episodes: Episode[] }) {
  const [pick, setPick] = useState(episodes[0]?.id ?? '');
  const ep = episodes.find((e) => e.id === pick) ?? episodes[0];
  if (!ep) return null;
  return (
    <div className="bio-layout">
      <nav className="bio-index" aria-label="Episodes">
        {episodes.map((e) => (
          <button key={e.id} className={e.id === pick ? 'active' : ''} aria-current={e.id === pick} onClick={() => setPick(e.id)}>{e.title}</button>
        ))}
      </nav>
      <article className="bio">
        <h3>{ep.title}</h3>
        <p className="small quiet">{ep.years}</p>
        {ep.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        <h4>Milestones</h4>
        <dl className="milestones">
          {ep.milestones.map(([y, t]) => <div key={y + t}><dt>{y}</dt><dd>{t}</dd></div>)}
        </dl>
      </article>
    </div>
  );
}

/** The sets of pages, with a switch between them. */
export function HistoryPages({ network, scenario }: { network: Network; scenario: RailScenario }) {
  const [page, setPage] = useState<'lives' | 'roads' | 'episodes'>('lives');
  const episodes = useMemo(() => EPISODES.filter((e) => ofScenario(e, scenario.id)), [scenario]);
  const tab = (id: typeof page, label: string) => <button role="tab" aria-selected={page === id} className={page === id ? 'active' : ''} onClick={() => setPage(id)}>{label}</button>;
  return (
    <div className="history-pages">
      <div className="segmented" role="tablist" aria-label="History">
        {tab('lives', 'Biographies')}
        {tab('roads', 'Railroads')}
        {episodes.length > 0 && tab('episodes', 'The age')}
      </div>
      {page === 'lives' ? <BiographyPages network={network} /> : page === 'roads' ? <RailroadPages scenario={scenario} /> : <EpisodePages episodes={episodes} />}
    </div>
  );
}
