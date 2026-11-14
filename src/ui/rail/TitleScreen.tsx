import { useMemo, useRef, useState } from 'react';
import { buildNetwork, routeMiles } from '../../sim/rail/network';
import type { NewGameOptions } from '../../sim/rail/player';
import { MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import { CALENDAR_FIRST, CALENDAR_LAST, CLIMATE_ORDER, CLIMATES, LATE_STARTS, SANDBOX_FUNDS, VOLATILITIES, type Climate, type SandboxOptions } from '../../sim/rail/sandbox';
import type { RailScenario } from '../../sim/rail/types';
import { formatDollars } from '../format';
import { loadSaves } from './GameMenu';
import { HistoryPages } from './History';
import { NewGame } from './NewGame';
import { RailMap } from './RailMap';
import { TitleArt } from './TitleArt';

// What you see when the program opens: the name of the game, a picture, and
// four doors. Starting a game leads through a choice of scenario or sandbox
// and then to the question of who you are.

export type TitlePage = 'home' | 'new' | 'scenario' | 'sandbox' | 'who' | 'load' | 'how' | 'history';

/** Scenarios promised and not yet built, so the list shows where the game is going. */
const TO_COME = [
  { name: 'The Railway Mania', region: 'Great Britain', years: '1844 to 1848' },
  { name: 'The Pacific Railroad', region: 'Omaha to Sacramento', years: '1862 to 1869' },
  { name: 'The Grand Campaign', region: 'North America', years: '1830 to 1930' },
];

function ScenarioFacts({ scenario }: { scenario: RailScenario }) {
  const network = useMemo(() => buildNetwork(scenario), [scenario]);
  const miles = scenario.railroads.reduce((s, r) => s + routeMiles(r), 0);
  const first = scenario.barons.filter((b) => !b.arrives && !b.heirOf);
  const later = scenario.barons.filter((b) => b.arrives && !b.heirOf);
  return (
    <div className="scenario-facts">
      <figure className="scenario-map">
        <RailMap network={network} selection={null} route={null} onSelect={() => {}} controllers={Object.fromEntries(scenario.railroads.map((r) => [r.id, r.baron ?? 'board']))} resources={false} />
      </figure>
      <h3>{scenario.name}</h3>
      <p className="quiet small">{scenario.region}</p>
      <dl className="facts">
        <div><dt>The years</dt><dd>January {scenario.startYear} to December {scenario.endYear}</dd></div>
        <div><dt>Railroads</dt><dd>{scenario.railroads.length} companies, {miles.toLocaleString('en-US')} miles</dd></div>
        <div><dt>Cities</dt><dd>{scenario.cities.length}</dd></div>
        <div><dt>At the table</dt><dd>{first.map((b) => b.name).join(', ')}</dd></div>
        {later.length > 0 && <div><dt>Coming later</dt><dd>{later.map((b) => `${b.name} (${b.arrives})`).join(', ')}</dd></div>}
        <div><dt>Your own man starts with</dt><dd>{formatDollars(scenario.startingCash)}, or what his background gives</dd></div>
      </dl>
      <p className="quiet small">{scenario.sourceNote}</p>
    </div>
  );
}

function SandboxSetup({ scenarios, scenarioId, setScenarioId, rules, setRules, head, setHead }: {
  scenarios: RailScenario[]; scenarioId: string; setScenarioId: (id: string) => void;
  rules: SandboxOptions; setRules: (r: SandboxOptions) => void; head: number; setHead: (n: number) => void;
}) {
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]!;
  const chiefs = scenario.barons.filter((b) => !b.heirOf).length;
  const calendar = rules.calendar ?? scenario.startYear;
  const span = scenario.endYear - scenario.startYear;
  const moved = calendar !== scenario.startYear;
  const set = (patch: Partial<SandboxOptions>) => setRules({ ...rules, ...patch });
  const arrive = calendar + head;
  const ends = rules.endYear === null ? 'never' : String((rules.endYear ?? arrive + span) - arrive);
  return (
    <div className="sandbox-setup">
      <label className="desk-row"><span>The map</span>
        <select value={scenario.id} onChange={(e) => setScenarioId(e.target.value)}>
          {scenarios.map((s) => <option key={s.id} value={s.id}>{s.region}: {s.railroads.length} railroads, {s.cities.length} cities</option>)}
        </select>
      </label>
      <label className="desk-row"><span>Opens in</span>
        <span className="range-row">
          <input type="range" min={CALENDAR_FIRST} max={CALENDAR_LAST} step={1} value={calendar} aria-label="The year the game opens"
            onChange={(e) => set({ calendar: Number(e.target.value), endYear: rules.endYear === null ? null : Number(e.target.value) + head + (ends === 'never' ? span : Number(ends)), ...(Number(e.target.value) !== scenario.startYear ? { history: false } : {}) })} />
          <strong>January {calendar}</strong>
        </span>
      </label>
      <label className="desk-row"><span>Rival barons</span>
        <span className="range-row">
          <input type="range" min={0} max={chiefs} step={1} value={rules.rivals ?? chiefs} aria-label="Number of rival barons" onChange={(e) => set({ rivals: Number(e.target.value) })} />
          <strong>{(rules.rivals ?? chiefs) === chiefs ? `All ${chiefs}` : rules.rivals === 0 ? 'None' : rules.rivals}</strong>
        </span>
      </label>
      <label className="desk-row"><span>Railroads</span>
        <span className="range-row">
          <input type="range" min={0} max={scenario.railroads.length} step={1} value={rules.roads ?? scenario.railroads.length} aria-label="Number of railroads at the start" onChange={(e) => set({ roads: Number(e.target.value) })} />
          <strong>{(rules.roads ?? scenario.railroads.length) === scenario.railroads.length ? `All ${scenario.railroads.length}` : rules.roads === 0 ? 'None: an empty map' : rules.roads === 1 ? 'The longest' : `The ${rules.roads} longest`}</strong>
        </span>
      </label>
      <label className="desk-row"><span>Business</span>
        <select value={rules.economy ?? 'steady'} onChange={(e) => set({ economy: e.target.value as Climate })}>
          {CLIMATE_ORDER.map((c) => <option key={c} value={c}>{CLIMATES[c].label}: {CLIMATES[c].blurb}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>The market</span>
        <select value={rules.volatility ?? 1} onChange={(e) => set({ volatility: Number(e.target.value) })}>
          {VOLATILITIES.map((v) => <option key={v.value} value={v.value}>{v.label}{v.value === 1 ? '' : `: prices move ${v.value < 1 ? 'half' : `${v.value} times`} as hard`}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>Ready money</span>
        <select value={rules.cash ?? 0} onChange={(e) => set({ cash: Number(e.target.value) || undefined })}>
          <option value={0}>What your man would have</option>
          {SANDBOX_FUNDS.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>Head start</span>
        <select value={head} onChange={(e) => { const n = Number(e.target.value); setHead(n); if (typeof rules.endYear === 'number') set({ endYear: rules.endYear + n - head }); }}>
          {LATE_STARTS.map((n) => <option key={n} value={n}>{n ? `The barons play ${n} years before you arrive` : 'None: you start with the barons'}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>History</span>
        <select value={moved || rules.history === false ? 'off' : 'on'} disabled={moved} onChange={(e) => set({ history: e.target.value === 'on' })}>
          <option value="on">The panics, fires and strikes of history, on their dates</option>
          <option value="off">No history: only what the market and the weather bring</option>
        </select>
      </label>
      <label className="desk-row"><span>Play for</span>
        <select value={ends} onChange={(e) => set({ endYear: e.target.value === 'never' ? null : arrive + Number(e.target.value) })}>
          {[span, span + 10, span + 20, 50].map((n) => <option key={n} value={n}>{n} years from your arrival, to December {arrive + n}</option>)}
          <option value="never">No end</option>
        </select>
      </label>
      <p className="quiet small">
        The map and its companies are the scenario's, whatever year you open on. {moved ? 'On a calendar of your own the dated events of history are left out, and the barons come and go as many years later. ' : ''}
        A head start is only for a man of your own making. Rivals left out never come to the Street, and their roads answer to their own boards.
      </p>
    </div>
  );
}

export function TitleScreen({ scenarios, start = 'home', canContinue, current, onContinue, onStart, onLoad, onCancel }: {
  scenarios: RailScenario[];
  start?: TitlePage;
  /** A game is already on the table. */
  canContinue: boolean;
  current?: RailGameState;
  onContinue: () => void;
  onStart: (scenarioId: string, o: NewGameOptions) => void;
  onLoad: (g: RailGameState) => void;
  /** Leave without starting anything, when the menu was opened from a game. */
  onCancel?: () => void;
}) {
  const [page, setPage] = useState<TitlePage>(start);
  const [scenarioId, setScenarioId] = useState(scenarios[0]!.id);
  const [sandbox, setSandbox] = useState(false);
  // A sandbox opens on an empty map unless you ask for the roads.
  const [rules, setRules] = useState<SandboxOptions>({ roads: 0 });
  const [head, setHead] = useState(0);
  const [note, setNote] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]!;
  const network = useMemo(() => buildNetwork(scenario), [scenario]);
  const saves = useMemo(() => (page === 'load' ? loadSaves() : []), [page]);
  const calendar = rules.calendar ?? scenario.startYear;
  const span = scenario.endYear - scenario.startYear;
  // Play runs for its years from the day you arrive.
  const sandboxRules: SandboxOptions | undefined = sandbox ? { ...rules, calendar, startYear: calendar + head, endYear: rules.endYear === null ? null : rules.endYear ?? calendar + head + span } : undefined;
  const upload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const g = JSON.parse(await f.text()) as RailGameState;
      if (!g.companies || !g.scenarioId || typeof g.year !== 'number') throw new Error('not a game');
      onLoad(g);
    } catch {
      setNote('That file is not a saved game.');
    }
  };
  const back = (to: TitlePage = 'home') => <button className="link title-back" onClick={() => setPage(to)}>◂ Back</button>;

  if (page === 'who') {
    return (
      <NewGame scenario={scenario} rules={sandboxRules} onCancel={() => setPage(sandbox ? 'sandbox' : 'scenario')}
        onStart={(o) => onStart(scenario.id, o)} />
    );
  }

  return (
    <div className="title-screen" role="dialog" aria-modal="true" aria-label="The Railroad Gazette">
      <div className={`title-card page-${page}`}>
        {page === 'home' && (
          <>
            <header className="title-head">
              <p className="kicker">A game of railroads and the men who fought over them</p>
              <h1>The Railroad Gazette</h1>
            </header>
            <TitleArt />
            <nav className="title-menu" aria-label="Main menu">
              {canContinue && current && <button className="primary" onClick={onContinue}>Continue the Game <span className="small">{MONTH_NAMES[current.month - 1]} {current.year}</span></button>}
              <button className={canContinue ? 'secondary' : 'primary'} onClick={() => setPage('new')}>Start a New Game</button>
              <button className="secondary" onClick={() => { setNote(''); setPage('load'); }}>Load a Saved Game</button>
              <button className="secondary" onClick={() => setPage('how')}>How to Play</button>
              <button className="secondary" onClick={() => setPage('history')}>History</button>
            </nav>
            {onCancel && <button className="link small" onClick={onCancel}>Back to the game</button>}
          </>
        )}

        {page === 'new' && (
          <>
            {back()}
            <h2>Start a New Game</h2>
            <div className="title-choice">
              <button className="choice-card" onClick={() => { setSandbox(false); setPage('scenario'); }}>
                <strong>Choose a Scenario</strong>
                <span className="small">A map, a set of companies and rivals, and a span of years, as history left them. Pick one and see how it stands before you begin.</span>
              </button>
              <button className="choice-card" onClick={() => { setSandbox(true); setPage('sandbox'); }}>
                <strong>Sandbox</strong>
                <span className="small">Take a scenario's map and set your own conditions: the year, from 1830 to 1930, the number of rivals and railroads, the state of business, how wild the market is, and more.</span>
              </button>
            </div>
          </>
        )}

        {page === 'scenario' && (
          <>
            {back('new')}
            <div className="scenario-head">
              <h2>Choose a Scenario</h2>
              <button className="primary" onClick={() => setPage('who')}>Play {scenario.name}</button>
            </div>
            <div className="scenario-layout">
              <ul className="plain scenario-list" role="radiogroup" aria-label="Scenarios">
                {scenarios.map((s) => (
                  <li key={s.id}>
                    <button role="radio" aria-checked={s.id === scenarioId} className={`scenario-item${s.id === scenarioId ? ' active' : ''}`} onClick={() => setScenarioId(s.id)}>
                      <strong>{s.name}</strong>
                      <span className="small">{s.region}, {s.startYear} to {s.endYear}</span>
                    </button>
                  </li>
                ))}
                {TO_COME.map((s) => (
                  <li key={s.name}>
                    <button className="scenario-item" disabled>
                      <strong>{s.name}</strong>
                      <span className="small">{s.region}, {s.years}. In preparation.</span>
                    </button>
                  </li>
                ))}
              </ul>
              <ScenarioFacts scenario={scenario} />
            </div>
          </>
        )}

        {page === 'sandbox' && (
          <>
            {back('new')}
            <h2>Sandbox</h2>
            <div className="scenario-layout">
              <SandboxSetup scenarios={scenarios} scenarioId={scenarioId} setScenarioId={setScenarioId} rules={rules} setRules={setRules} head={head} setHead={setHead} />
              <ScenarioFacts scenario={scenario} />
            </div>
            <div className="modal-actions">
              <button className="primary" onClick={() => setPage('who')}>Next: who are you?</button>
            </div>
          </>
        )}

        {page === 'load' && (
          <>
            {back()}
            <h2>Load a Saved Game</h2>
            {saves.length === 0 ? <p className="quiet small">No saved games in this browser yet. Save one from the Game menu while you play.</p> : (
              <ul className="plain save-list">
                {saves.map((s) => (
                  <li key={s.name}>
                    <div>
                      <strong>{s.name}</strong>
                      <span className="quiet small"> · {MONTH_NAMES[s.month - 1]} {s.year}, worth {formatDollars(s.worth)} · saved {new Date(s.savedAt).toLocaleDateString()}</span>
                    </div>
                    <div className="pool-actions"><button className="link small" onClick={() => onLoad(s.state)}>Load</button></div>
                  </li>
                ))}
              </ul>
            )}
            <div className="modal-actions">
              <button className="secondary" onClick={() => file.current?.click()}>Load from a file</button>
              <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => upload(e.target.files?.[0])} />
            </div>
            {note && <p className="small down" role="status">{note}</p>}
          </>
        )}

        {page === 'how' && (
          <>
            {back()}
            <h2>How to Play</h2>
            <p className="quiet">This page is left empty for now. The guide will be written when the game has settled into its final shape.</p>
            <p className="quiet small">Until then, every panel in the game has a small question mark beside its title that explains what it does, and the Keys button lists the keyboard shortcuts.</p>
          </>
        )}

        {page === 'history' && (
          <>
            {back()}
            <h2>History</h2>
            <HistoryPages network={network} scenario={scenario} />
          </>
        )}
      </div>
    </div>
  );
}
