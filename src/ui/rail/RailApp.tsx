import { useEffect, useMemo, useState } from 'react';
import { findRoute, routeMiles } from '../../sim/rail/network';
import { navigationOpen, networkFor, newRailGame, worldOf, railNetWorth, railStep, type RailAction, type RailGameState, type RailNews } from '../../sim/rail/railGame';
import { formatDate, formatDollars } from '../format';
import { Sparkline } from '../Sparkline';
import { RailDetail, Swatch } from './RailDetail';
import { RailMap, type MapMode } from './RailMap';
import { FoundCompany } from './FinanceDesk';
import { PoolsPanel } from './PoolsPanel';
import { notorietyWord } from '../../sim/rail/darkArts';
import { baronActive, baronActivity } from '../../sim/rail/rivals';
import { ShareList } from './ShareList';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { baronColor, INDEPENDENT_COLOR, PLAYER_COLOR, type Controllers, type Selection } from './selection';

const SCENARIO_ID = 'trunk-lines-1865';
const SAVE_KEY = 'international-finance:rail:v5';
/** The network as the game opens: its cities and barons don't change. */
const { network: baseNetwork } = networkFor(SCENARIO_ID);

function loadSave(): RailGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as RailGameState) : null;
  } catch {
    return null;
  }
}

function writeSave(state: RailGameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable; the game still plays.
  }
}

const freshGame = () => newRailGame(SCENARIO_ID, Math.floor(Math.random() * 2 ** 32));

/** The railroad empire desk: the network, the share list and the month's news. */
export function RailApp() {
  const [game, setGame] = useState<RailGameState>(() => loadSave() ?? freshGame());
  const { network } = worldOf(game);
  const scenario = network.scenario;
  const [selection, setSelection] = useState<Selection>(null);
  const [mapMode, setMapMode] = useState<MapMode>('control');
  const [newsView, setNewsView] = useState<'month' | 'archive'>('month');
  const [routeFrom, setRouteFrom] = useState('');
  const [routeTo, setRouteTo] = useState('');
  const route = useMemo(() => (routeFrom && routeTo ? findRoute(network, routeFrom, routeTo) : null), [network, routeFrom, routeTo]);

  useEffect(() => writeSave(game), [game]);
  const act = (a: RailAction) => setGame((g) => railStep(g, a));
  const worth = railNetWorth(game);
  const controllers: Controllers = useMemo(() => Object.fromEntries(Object.entries(game.companies).map(([id, c]) => [id, c.controller])), [game.companies]);
  const myLines = controlledBy(game, PLAYER);
  const myMiles = myLines.reduce((s, id) => s + routeMiles(network.railroads.get(id)!), 0);
  const start = game.worthHistory[0] ?? scenario.startingCash;

  return (
    <div className="desk">
      <header className="topbar">
        <div className="brand">
          <h1>The Railroad Gazette</h1>
          <p className="kicker">{scenario.region} · {scenario.name}</p>
        </div>
        <div className="dateline-wrap">
          <p className="dateline">{game.finished ? 'The game is over' : formatDate(game.year, game.month)}</p>
          {!game.finished && <p className="quiet small season">{navigationOpen(game) ? 'Boats running on the lakes and canal' : 'Canal and Hudson closed by ice'}</p>}
        </div>
        <dl className="stats">
          <div><dt>Cash</dt><dd>{formatDollars(game.cash)}</dd></div>
          <div><dt>Miles you control</dt><dd>{myMiles.toLocaleString('en-US')}</dd></div>
          <div><dt>Net worth</dt><dd className={worth < start ? 'down' : ''}>{formatDollars(worth)}</dd></div>
          <div><dt>Notoriety</dt><dd className={game.notoriety >= 50 ? 'down' : ''} title={`${Math.round(game.notoriety)} out of 100`}>{notorietyWord(game.notoriety)}</dd></div>
          <div><dt>Business</dt><dd>{game.economy > 1.04 ? 'Brisk' : game.economy < 0.88 ? 'Depression' : game.economy < 0.96 ? 'Slack' : 'Steady'}</dd></div>
        </dl>
        {game.finished ? (
          <button className="primary" onClick={() => setGame(freshGame())}>Start a new game</button>
        ) : (
          <button className="primary" onClick={() => act({ type: 'endTurn' })}>End the month</button>
        )}
      </header>

      <main className="layout">
        <div className="main-col">
          <section className="panel map-panel" aria-labelledby="map-title">
            <div className="panel-head">
              <h2 id="map-title">{mapMode === 'control' ? 'Who controls the lines' : `Traffic, ${formatDate(lastMonth(game).year, lastMonth(game).month)}`}</h2>
              <div className="segmented" role="group" aria-label="Map view">
                <button className={mapMode === 'control' ? 'active' : ''} onClick={() => setMapMode('control')}>Control</button>
                <button className={mapMode === 'traffic' ? 'active' : ''} onClick={() => setMapMode('traffic')}>Traffic</button>
              </div>
            </div>
            <RailMap network={network} selection={selection} route={route} onSelect={setSelection} mode={mapMode} density={game.density} controllers={controllers} projects={game.projects} />
            {mapMode === 'control' ? <MapKey game={game} /> : <p className="quiet small map-note">Line width shows the tons and passengers each stretch carried last month. Through freight shifts to the boats from April to November.</p>}
          </section>
          <ShareList network={network} game={game} act={act} selection={selection} onSelect={setSelection} />
          <section className="panel fortune" aria-labelledby="fortune-title">
            <div className="panel-head">
              <h2 id="fortune-title">Your fortune</h2>
              <span className="quiet">Net worth at the end of each month since January {scenario.startYear}</span>
            </div>
            <Sparkline values={game.worthHistory} width={900} height={120} label="Your net worth by month" />
          </section>
        </div>

        <aside className="side-col">
          <section className="panel news" aria-labelledby="news-title">
            <div className="panel-head">
              <h2 id="news-title">{newsView === 'month' ? 'This month' : 'Back issues'}</h2>
              <div className="segmented" role="group" aria-label="News view">
                <button className={newsView === 'month' ? 'active' : ''} onClick={() => setNewsView('month')}>This month</button>
                <button className={newsView === 'archive' ? 'active' : ''} onClick={() => setNewsView('archive')}>Back issues</button>
              </div>
            </div>
            <div className="news-scroll">
              {newsView === 'month' ? (
                <RailNewsList items={game.news} />
              ) : game.archive.length === 0 ? (
                <p className="quiet">No back issues yet.</p>
              ) : (
                game.archive.map((issue) => (
                  <div key={`${issue.year}-${issue.month}`} className="gazette-month">
                    <h3>{formatDate(issue.year, issue.month)}</h3>
                    <RailNewsList items={issue.items} />
                  </div>
                ))
              )}
            </div>
          </section>
          <RailDetail network={network} game={game} selection={selection} onSelect={setSelection} act={act} />
          <PoolsPanel network={network} game={game} act={act} onSelect={setSelection} />
          <FoundCompany game={game} act={act} onFounded={(id) => setSelection({ kind: 'railroad', id })} />
          <section className="panel route-finder" aria-labelledby="route-title">
            <h2 id="route-title">Ship a carload</h2>
            <p className="quiet small">The cheapest way through, counting each change of company and each break of gauge.</p>
            <div className="route-pickers">
              <label>From <CitySelect value={routeFrom} onChange={setRouteFrom} /></label>
              <label>To <CitySelect value={routeTo} onChange={setRouteTo} /></label>
            </div>
            {route && route.legs.length > 0 && (
              <>
                <ol className="legs">
                  {route.legs.map((leg, i) => {
                    const rr = network.railroads.get(leg.railroad)!;
                    return (
                      <li key={i}>
                        <Swatch color={baronColor(network, controllers[rr.id])} />
                        <button className="link" onClick={() => setSelection({ kind: 'railroad', id: rr.id })}>{rr.short}</button>
                        <span className="quiet"> {network.cities.get(leg.from)!.name} to {network.cities.get(leg.to)!.name}, {leg.miles} miles</span>
                        {route.gaugeBreaks.includes(leg.from) && <span className="badge">reload for gauge</span>}
                      </li>
                    );
                  })}
                </ol>
                <p><strong>{route.miles.toLocaleString('en-US')} miles</strong> on {route.legs.length} {route.legs.length === 1 ? 'railroad' : 'railroads'}
                  {route.gaugeBreaks.length > 0 && `, with ${route.gaugeBreaks.length} break${route.gaugeBreaks.length > 1 ? 's' : ''} of gauge`}.</p>
              </>
            )}
            {routeFrom && routeTo && !route && <p className="quiet">No track joins those cities yet.</p>}
            {(routeFrom || routeTo) && (
              <button className="secondary" onClick={() => { setRouteFrom(''); setRouteTo(''); }}>Clear route</button>
            )}
          </section>
          <section className="panel" aria-labelledby="barons-title">
            <h2 id="barons-title">The barons</h2>
            <ul className="plain barons">
              {scenario.barons.map((b) => {
                const lines = scenario.railroads.filter((r) => controllers[r.id] === b.id);
                const away = (b.arrives && game.year < b.arrives) ? `arrives ${b.arrives}` : b.leaves && (game.year > b.leaves || (game.year === b.leaves && game.month > 8)) ? 'gone' : null;
                const doing = away ? [] : baronActivity(game, b.id);
                return (
                  <li key={b.id}>
                    <Swatch color={b.color} />
                    <button className="link" onClick={() => setSelection({ kind: 'baron', id: b.id })}>{b.name}</button>
                    <span className="quiet"> · {away ?? `${lines.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')} miles`}</span>
                    {doing.length > 0 && <span className="baron-doing small">{doing.join('. ')}.</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </main>
    </div>
  );
}

function CitySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const sorted = [...baseNetwork.scenario.cities].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Choose a city</option>
      {sorted.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

function MapKey({ game }: { game: RailGameState }) {
  return (
    <ul className="map-key" aria-label="Map key">
      {baseNetwork.scenario.barons.filter((b) => baronActive(game, b) && Object.values(game.companies).some((c) => c.controller === b.id)).map((b) => (
        <li key={b.id}><Swatch color={b.color} />{b.name.split(' ').slice(-1)[0]}</li>
      ))}
      <li><Swatch color={PLAYER_COLOR} />You</li>
      <li><Swatch color={INDEPENDENT_COLOR} />Independent</li>
      <li><span className="key-broad" aria-hidden="true" />Non-standard gauge</li>
    </ul>
  );
}

const NEWS_LABEL: Record<RailNews['kind'], string> = { season: 'The season', dividend: 'Dividends', market: 'Trade', report: 'Notes', control: 'The boardroom', building: 'Construction', finance: 'The money market', rivals: 'The barons', pool: 'Pools', event: 'The country', scandal: 'Scandal' };

function RailNewsList({ items }: { items: RailNews[] }) {
  if (!items.length) return <p className="quiet">Nothing of note on the lines this month.</p>;
  return (
    <ul className="news-list">
      {items.map((n, i) => (
        <li key={i} className="news-item">
          <span className="news-kind">{NEWS_LABEL[n.kind]}</span>
          <span className="news-text">{n.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** The month the latest results belong to. */
function lastMonth(game: RailGameState): { year: number; month: number } {
  const r = Object.values(game.companies)[0]?.results.at(-1);
  return r ? { year: r.year, month: r.month } : { year: game.year, month: game.month };
}
