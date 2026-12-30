import { useMemo, useRef, useState } from 'react';
import { buildNetwork, routeMiles } from '../../sim/rail/network';
import type { NewGameOptions } from '../../sim/rail/player';
import { drawRoads, enterScenario, MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import { calendarFirst, CALENDAR_LAST, CLIMATE_ORDER, CLIMATES, GROWTHS, LATE_STARTS, VOLATILITIES, type Climate, type SandboxOptions } from '../../sim/rail/sandbox';
import { INTERVAL_MAX, INTERVAL_MIN, madeRoads, MAX_RIVALS, MAX_ROADS } from '../../sim/rail/sandboxSetup';
import type { RailScenario } from '../../sim/rail/types';
import { formatDollars } from '../format';
import { loadSlots, previousAutosave } from './saveStorage';
import { INTEREST, isBritain, MANIA } from '../../sim/rail/era';
import { parseSave, saveMessage } from '../../sim/rail/saveGame';
import { HistoryPages } from './History';
import { NewGame } from './NewGame';
import { RailMap } from './RailMap';
import { TitleArt } from './TitleArt';
import { Tutorial } from './Tutorial';
import { MapStyleOptions, ThemeOptions } from './Options';

// What you see when the program opens: the name of the game, a picture, and
// four doors. Starting a game leads through a choice of scenario or sandbox
// and then to the question of who you are.

export type TitlePage = 'home' | 'new' | 'scenario' | 'sandbox' | 'who' | 'load' | 'how' | 'history' | 'options';

/** Scenarios promised and not yet built, so the list shows where the game is going. */
const TO_COME = [
  { name: 'The Grand Campaign', region: 'North America', years: '1830 to 1930' },
];

/** A sandbox as set: the rules from the menus, and the years the barons play before you. */
interface SandboxPlan {
  rules: SandboxOptions;
  head: number;
}

function ScenarioFacts({ scenario, plan, onPlay }: { scenario: RailScenario; plan?: SandboxPlan; onPlay?: () => void }) {
  enterScenario(scenario.id);
  // In a sandbox, only the roads that will exist are on the map: none at all on an empty one.
  const ids = plan ? new Set(plan.rules.roadIds ?? scenario.railroads.map((r) => r.id)) : null;
  const roads = plan?.rules.roadKind === 'random' ? plan.rules.madeRoads ?? [] : ids ? scenario.railroads.filter((r) => ids.has(r.id)) : scenario.railroads;
  const network = useMemo(() => buildNetwork({ ...scenario, railroads: roads }), [scenario, roads.map((r) => r.id).join(',')]);
  const miles = roads.reduce((s, r) => s + routeMiles(r), 0);
  const chiefs = scenario.barons.filter((b) => !b.heirOf && !b.firm);
  const first = chiefs.filter((b) => !b.arrives);
  const later = chiefs.filter((b) => b.arrives);
  const rivals = plan?.rules.rivals ?? chiefs.length;
  const starters = Math.min(rivals, plan?.rules.starters ?? first.length);
  const calendar = plan?.rules.calendar ?? scenario.startYear;
  const arrive = calendar + (plan?.head ?? 0);
  const end = plan ? (plan.rules.endYear === null ? null : plan.rules.endYear ?? arrive + (scenario.endYear - scenario.startYear)) : scenario.endYear;
  const shift = calendar - scenario.startYear;
  const vol = VOLATILITIES.find((v) => v.value === (plan?.rules.volatility ?? 1));
  return (
    <div className="scenario-facts">
      <figure className="scenario-map">
        <RailMap network={network} selection={null} route={null} onSelect={() => {}} controllers={Object.fromEntries(roads.map((r) => [r.id, r.baron ?? 'board']))} resources={false} />
      </figure>
      <div className="facts-head">
        <div>
          <h3>{plan ? scenario.region : scenario.name}</h3>
          {!plan && <p className="quiet small">{scenario.region}</p>}
        </div>
        {onPlay && <button className="primary" onClick={onPlay}>Who are you? ▸</button>}
      </div>
      <dl className="facts">
        <div><dt>The years</dt><dd>{MONTH_NAMES[(plan?.head ? 1 : scenario.startMonth ?? 1) - 1]} {arrive} to {end === null ? 'no end' : `December ${end}`}</dd></div>
        <div><dt>Railroads</dt><dd>{roads.length ? `${roads.length} ${roads.length === 1 ? 'company' : 'companies'}, ${miles.toLocaleString('en-US')} miles` : 'None, an empty map'}</dd></div>
        <div><dt>Cities</dt><dd>{scenario.cities.length}</dd></div>
        {plan ? (
          <>
            <div><dt>Rival barons</dt><dd>{rivals || 'None'}</dd></div>
            {rivals > 0 && <div><dt>Baron starts</dt><dd>{plan.rules.starts === 'random' ? 'By chance' : `${starters} at first${starters < rivals ? `, then one every ${plan.rules.interval ?? 2}+ years` : ''}`}{plan.head > 0 ? `, with a ${plan.head} years' head start` : ''}</dd></div>}
            <div><dt>Business</dt><dd>{CLIMATES[plan.rules.economy ?? 'steady'].label}</dd></div>
            <div><dt>The market</dt><dd>{vol?.label ?? 'Historical'}</dd></div>
            <div><dt>History</dt><dd>{plan.rules.history === 'random' || plan.rules.history === false ? 'Random' : 'Historic'}</dd></div>
          </>
        ) : (
          <>
            <div><dt>At the table</dt><dd>{first.length ? first.map((b) => b.name).join(', ') : 'No rival barons'}</dd></div>
            {later.length > 0 && <div><dt>Coming later</dt><dd>{later.map((b) => `${b.name} (${b.arrives! + shift})`).join(', ')}</dd></div>}
          </>
        )}
      </dl>
      {!plan && <p className="quiet small">{scenario.sourceNote}</p>}
    </div>
  );
}

/** A two-way toggle in a setup row. */
function Pick<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; tip?: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <span className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? 'active' : ''} data-tip={o.tip} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </span>
  );
}

/** A map's own rivals. A map with none of its own opens with a few newcomers. */
const NEWCOMERS = { rivals: 6, starters: 3 };
const chiefsOf = (s: RailScenario) => s.barons.filter((b) => !b.heirOf && !b.firm);
const usualRivals = (s: RailScenario) => chiefsOf(s).length || NEWCOMERS.rivals;
const usualStarters = (s: RailScenario) => (chiefsOf(s).length ? chiefsOf(s).filter((b) => !b.arrives).length : NEWCOMERS.starters);

/** Britain is one map in the sandbox: the roads of 1844 before the Mania's bust, those of 1848 from then on, so its own history lies nearest the year it opens. */
/** The year the roads of 1844 open, when no year is set. */
const MANIA_OPENS = 1844;
export const britainFor = (calendar: number) => (calendar < 1848 ? MANIA : INTEREST);

function SandboxSetup({ scenarios, scenarioId, setScenarioId, rules, setRules, head, setHead }: {
  scenarios: RailScenario[]; scenarioId: string; setScenarioId: (id: string, patch?: Partial<SandboxOptions>) => void;
  rules: SandboxOptions; setRules: (r: SandboxOptions) => void; head: number; setHead: (n: number) => void;
}) {
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]!;
  const rivals = rules.rivals ?? usualRivals(scenario);
  const calendar = rules.calendar ?? scenario.startYear;
  const span = scenario.endYear - scenario.startYear;
  const set = (patch: Partial<SandboxOptions>) => setRules({ ...rules, ...patch });
  const random = rules.roadKind === 'random';
  const most = random ? MAX_ROADS : Math.min(MAX_ROADS, scenario.railroads.length);
  const roads = Math.min(most, rules.roads ?? most);
  // Which roads exist is drawn here, so the map beside it shows exactly the roads you will find.
  const draw = (n: number, kind = rules.roadKind) => {
    const seed = Math.floor(Math.random() * 2 ** 32);
    if (kind === 'random') return set({ roadKind: kind, roads: n, roadIds: undefined, madeRoads: madeRoads(scenario, n, seed) });
    return set({ roadKind: kind, roads: n, madeRoads: undefined, roadIds: n >= scenario.railroads.length ? undefined : drawRoads(scenario, n, seed) });
  };
  const starters = Math.min(rivals, rules.starters ?? usualStarters(scenario));
  const arrive = calendar + head;
  const ends = rules.endYear === null ? 'never' : String((rules.endYear ?? arrive + span) - arrive);
  const setRivals = (n: number) => set({ rivals: n, starters: Math.min(n, starters) });
  return (
    <div className="sandbox-setup">
      <label className="desk-row"><span>The map</span>
        <select value={scenario.id} onChange={(e) => setScenarioId(e.target.value)}>
          {scenarios.filter((s) => !isBritain(s.id) || s.id === (isBritain(scenario.id) ? scenario.id : MANIA)).map((s) => <option key={s.id} value={s.id}>{s.region}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>Opens in</span>
        <span className="range-row">
          <input type="range" min={calendarFirst(scenario.id)} max={CALENDAR_LAST} step={1} value={calendar} aria-label="The year the game opens"
            onChange={(e) => {
              const year = Number(e.target.value);
              const patch = { calendar: year, endYear: rules.endYear === null ? null : year + head + (ends === 'never' ? span : Number(ends)) };
              if (isBritain(scenario.id) && britainFor(year) !== scenario.id) setScenarioId(britainFor(year), patch);
              else set(patch);
            }} />
          <strong>{MONTH_NAMES[(scenario.startMonth ?? 1) - 1]} {calendar}</strong>
        </span>
      </label>
      <label className="desk-row" data-tip={chiefsOf(scenario).length ? 'The map\'s own barons come first, and past them, newcomers of no history. Barons left out never come, and their roads answer to their boards.' : 'Newcomers of no history. The roads they do not hold answer to their boards.'}><span>Rival barons</span>
        <span className="range-row">
          <input type="range" min={0} max={MAX_RIVALS} step={1} value={rivals} aria-label="Number of rival barons" onChange={(e) => setRivals(Number(e.target.value))} />
          <strong>{rivals === 0 ? 'None' : rivals}</strong>
        </span>
      </label>
      <div className="desk-row"><span>Railroads</span>
        <span className="setup-stack">
          <Pick label="Railroads" value={random ? 'random' : 'historical'} onChange={(v) => draw(Math.min(v === 'random' ? MAX_ROADS : Math.min(MAX_ROADS, scenario.railroads.length), roads), v)}
            options={[{ value: 'historical', label: 'Historical', tip: 'The roads that were really built here, drawn at random down to the number you choose.' }, { value: 'random', label: 'Random', tip: 'Roads of chance between the towns of the map, owned by no one in history.' }]} />
          <span className="range-row">
            <input type="range" min={0} max={most} step={1} value={roads} aria-label="Number of railroads at the start" onChange={(e) => draw(Number(e.target.value))} />
            <strong>{roads === 0 ? 'None' : roads}
              {roads > 0 && (random || roads < scenario.railroads.length) && <button type="button" className="link small" data-tip="Draw again" onClick={() => draw(roads)}> ↻</button>}
            </strong>
          </span>
        </span>
      </div>
      <label className="desk-row"><span>Business</span>
        <select value={rules.economy ?? 'steady'} onChange={(e) => set({ economy: e.target.value as Climate })}>
          {CLIMATE_ORDER.map((c) => <option key={c} value={c}>{CLIMATES[c].label}: {CLIMATES[c].blurb}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>The market</span>
        <select value={rules.volatility ?? 1} onChange={(e) => set({ volatility: Number(e.target.value) })}>
          {VOLATILITIES.map((v) => <option key={v.value} value={v.value}>{v.label}{v.value === 1 ? ', prices moving as they did' : `, prices moving ${v.value < 1 ? 'half' : `${v.value} times`} as hard`}</option>)}
        </select>
      </label>
      <label className="desk-row"><span>City growth</span>
        <select value={rules.growth ?? 'historic'} onChange={(e) => set({ growth: e.target.value === 'random' ? 'random' : undefined })}>
          {GROWTHS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
      </label>
      <div className="desk-row"><span>Baron starts</span>
        <span className="setup-stack">
          <Pick label="Baron starts" value={rules.starts === 'random' ? 'random' : 'set'} onChange={(v) => set({ starts: v, starters: v === 'set' ? starters : undefined, interval: v === 'set' ? rules.interval ?? 2 : undefined })}
            options={[{ value: 'set', label: 'Set', tip: 'Choose how many barons start with a head start, and how often the rest arrive.' }, { value: 'random', label: 'Random', tip: 'The game draws which barons start and how often the rest arrive.' }]} />
          {rules.starts !== 'random' && (
            <span className="range-row" data-tip="Barons at work from the first. The rest arrive later, on dates of chance, each founding a road or buying control of an independent one.">
              <input type="range" min={0} max={rivals} step={1} value={starters} aria-label="Barons with a head start" disabled={rivals === 0} onChange={(e) => set({ starters: Number(e.target.value), interval: rules.interval ?? 2 })} />
              <strong>{starters === 0 ? 'None at first' : `${starters} at first`}</strong>
            </span>
          )}
          <span className="range-row" data-tip="Years the barons at work play before you arrive. Only a man of your own making arrives late.">
            <input type="range" min={0} max={LATE_STARTS.length - 1} step={1} value={Math.max(0, LATE_STARTS.indexOf(head))} aria-label="Head start in years"
              onChange={(e) => { const n = LATE_STARTS[Number(e.target.value)] ?? 0; setHead(n); if (typeof rules.endYear === 'number') set({ endYear: rules.endYear + n - head }); }} />
            <strong>{head ? `${head} years' head start` : 'No head start'}</strong>
          </span>
          {rules.starts !== 'random' && (
            <span className="range-row" data-tip="The fewest years between one new baron's arrival and the next.">
              <input type="range" min={INTERVAL_MIN} max={INTERVAL_MAX} step={1} value={rules.interval ?? 2} aria-label="Years between new barons" disabled={starters >= rivals} onChange={(e) => set({ interval: Number(e.target.value), starters })} />
              <strong>{`A new one every ${rules.interval ?? 2}+ yr`}</strong>
            </span>
          )}
        </span>
      </div>
      <div className="desk-row"><span>History</span>
        <Pick label="History" value={rules.history === 'random' || rules.history === false ? 'random' : 'historic'} onChange={(v) => set({ history: v === 'random' ? 'random' : true })}
          options={[{ value: 'historic', label: 'Historic', tip: 'The panics, wars, tariffs and laws of history happen on their dates, from the year the game opens.' }, { value: 'random', label: 'Random', tip: 'Downturns, wars and politics come by chance.' }]} />
      </div>
      <label className="desk-row"><span>Play for</span>
        <select value={ends} onChange={(e) => set({ endYear: e.target.value === 'never' ? null : arrive + Number(e.target.value) })}>
          {[span, span + 10, span + 20, 50].map((n) => <option key={n} value={n}>{n} years from your arrival, to December {arrive + n}</option>)}
          <option value="never">No end</option>
        </select>
      </label>
    </div>
  );
}

export function TitleScreen({ scenarios, start = 'home', canContinue, current, saveNotice, onContinue, onStart, onLoad, onCancel }: {
  scenarios: RailScenario[];
  start?: TitlePage;
  /** A game is already on the table. */
  canContinue: boolean;
  current?: RailGameState;
  saveNotice?: string;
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
  const [rules, setRules] = useState<SandboxOptions>({ roads: 0, roadIds: [] });
  const [head, setHead] = useState(0);
  const [note, setNote] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]!;
  // Every map can be played as a sandbox.
  const sandboxScenarios = scenarios;
  const network = useMemo(() => buildNetwork(scenario), [scenario]);
  const slots = useMemo(() => (page === 'load' ? loadSlots() : { saves: [], notice: undefined }), [page]);
  const saves = slots.saves;
  const backup = useMemo(() => page === 'load' ? previousAutosave().state : null, [page]);
  const calendar = rules.calendar ?? scenario.startYear;
  const span = scenario.endYear - scenario.startYear;
  // Play runs for its years from the day you arrive.
  // Arrivals are always the sandbox's own: those at work from the first, and a new man every so often after.
  const rivals = rules.rivals ?? usualRivals(scenario);
  const arrivals: SandboxOptions = rules.starts === 'random' ? {} : { starters: Math.min(rivals, rules.starters ?? usualStarters(scenario)), interval: rules.interval ?? 2 };
  const sandboxRules: SandboxOptions | undefined = sandbox ? { ...rules, ...(scenario.sandboxOnly ? { rivals } : {}), ...arrivals, calendar, startYear: calendar + head, endYear: rules.endYear === null ? null : rules.endYear ?? calendar + head + span } : undefined;
  const upload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const g = parseSave(await f.text());
      onLoad(g);
    } catch (err) {
      setNote(saveMessage(err));
    } finally { if (file.current) file.current.value = ''; }
  };
  const back = (to: TitlePage = 'home') => <button className="link title-back" onClick={() => setPage(to)}>◂ Back</button>;

  if (page === 'who') {
    return (
      <NewGame scenario={scenario} rules={sandboxRules} onCancel={() => setPage(sandbox ? 'sandbox' : 'scenario')}
        onStart={(o) => onStart(scenario.id, o)} />
    );
  }

  return (
    <div className="title-screen" role="dialog" aria-modal="true" aria-label="The Iron Barons">
      <div className={`title-card page-${page}`}>
        {page === 'home' && (
          <>
            <header className="title-head">
              <p className="kicker">Build your Fortune in the Age of Steel, Steam &amp; Speculation.</p>
              <h1>The Iron Barons</h1>
            </header>
            <div className="title-plate"><TitleArt /></div>
            {saveNotice && <p className="small" role="status">{saveNotice}</p>}
            <nav className="title-menu" aria-label="Main menu">
              {canContinue && current && <button className="primary" onClick={onContinue}>Continue the Game <span className="small">{MONTH_NAMES[current.month - 1]} {current.year}</span></button>}
              <button className={canContinue ? 'secondary' : 'primary'} onClick={() => setPage('new')}>Start a New Game</button>
              <button className="secondary" onClick={() => { setNote(''); setPage('load'); }}>Load a Saved Game</button>
              <button className="secondary" onClick={() => setPage('how')}>How to Play</button>
              <button className="secondary" onClick={() => setPage('history')}>History</button>
              <button className="secondary" onClick={() => setPage('options')}>Options</button>
            </nav>
            {onCancel && <button className="link small" onClick={onCancel}>Back to the game</button>}
          </>
        )}

        {page === 'new' && (
          <>
            {back()}
            <h2>Start a New Game</h2>
            <div className="title-choice">
              <button className="choice-card" onClick={() => { setSandbox(false); if (scenario.sandboxOnly) setScenarioId(scenarios[0]!.id); setPage('scenario'); }}>
                <strong>Choose a Scenario</strong>
                <span className="small">A map, a set of companies and rivals, and a span of years, as history left them. Pick one and see how it stands before you begin.</span>
              </button>
              <button className="choice-card" onClick={() => { setSandbox(true); if (!sandboxScenarios.some((x) => x.id === scenarioId)) setScenarioId(sandboxScenarios[0]!.id); setPage('sandbox'); }}>
                <strong>Sandbox</strong>
                <span className="small">Pick a map and set your own conditions, such as the year, from 1830 to 1940, the rivals and railroads, the state of business, how wild the market is, and more.</span>
              </button>
            </div>
          </>
        )}

        {page === 'scenario' && (
          <>
            {back('new')}
            <h2>Choose a Scenario</h2>
            <div className="scenario-layout">
              <ul className="plain scenario-list" role="radiogroup" aria-label="Scenarios">
                {scenarios.filter((s) => !s.sandboxOnly).map((s) => (
                  <li key={s.id} className={`scenario-row${s.id === scenarioId ? ' active' : ''}`}>
                    <button role="radio" aria-checked={s.id === scenarioId} className={`scenario-item${s.id === scenarioId ? ' active' : ''}`} onClick={() => setScenarioId(s.id)}>
                      <strong>{s.name}</strong>
                      <span className="small">{s.region}, {s.startYear} to {s.endYear}</span>
                    </button>
                    <button className="primary scenario-play" aria-label={`Play ${s.name}`} onClick={() => { setScenarioId(s.id); setPage('who'); }}>Play</button>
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
              <SandboxSetup scenarios={sandboxScenarios} scenarioId={scenarioId} setScenarioId={(picked, patch = {}) => {
                const next = { ...rules, ...patch };
                // Britain's roads are those of the year it opens; Japan's calendar opens no earlier than its first railroad.
                const id = isBritain(picked) ? britainFor(next.calendar ?? MANIA_OPENS) : picked;
                const sc = scenarios.find((x) => x.id === id) ?? scenario;
                if (next.calendar !== undefined && next.calendar < calendarFirst(id)) next.calendar = calendarFirst(id);
                // Another map plays for its own span of years, unless the game is to have no end.
                if (id !== scenarioId && next.endYear !== null) next.endYear = undefined;
                setScenarioId(id);
                const seed = Math.floor(Math.random() * 2 ** 32);
                setRules(next.roadKind === 'random' ? { ...next, madeRoads: madeRoads(sc, next.roads ?? 0, seed) } : { ...next, roads: next.roads === undefined ? undefined : Math.min(next.roads, sc.railroads.length), roadIds: next.roads === undefined || next.roads >= sc.railroads.length ? undefined : drawRoads(sc, next.roads, seed) });
              }} rules={rules} setRules={setRules} head={head} setHead={setHead} />
              <ScenarioFacts scenario={scenario} plan={{ rules, head }} onPlay={() => setPage('who')} />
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
                      <span className="quiet small"> · {s.state.clock.day} {MONTH_NAMES[s.month - 1]} {s.year}, worth {formatDollars(s.worth)} · saved {new Date(s.savedAt).toLocaleDateString()}</span>
                    </div>
                    <div className="pool-actions"><button className="link small" onClick={() => onLoad(s.state)}>Load</button></div>
                  </li>
                ))}
              </ul>
            )}
            {slots.notice && <p className="small" role="status">{slots.notice}</p>}
            {backup && <p><button className="secondary" onClick={() => onLoad(backup)}>Restore previous autosave ({backup.clock.day} {MONTH_NAMES[backup.month - 1]} {backup.year})</button></p>}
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
            <Tutorial />
          </>
        )}

        {page === 'options' && (
          <>
            {back()}
            <h2>Options</h2>
            <MapStyleOptions />
            <ThemeOptions />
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
