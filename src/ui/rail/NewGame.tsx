import { useState } from 'react';
import {
  BARON_PORTRAITS, COLLARS, DEFAULT_PORTRAIT, HAIR_COLORS, HAIRS, HATS, playableBarons, WHISKERS,
  type NewGameOptions, type Portrait as P,
} from '../../sim/rail/player';
import { routeMiles } from '../../sim/rail/network';
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from '../../sim/rail/difficulty';
import { BARON_TRAITS, MAX_TRAITS, TRAIT_IDS, TRAITS, type TraitId } from '../../sim/rail/traits';
import { BACKGROUND_IDS, BACKGROUNDS, type BackgroundId } from '../../sim/rail/backgrounds';
import { LATE_ENDS, LATE_STARTS, SANDBOX_FUNDS, type SandboxOptions } from '../../sim/rail/sandbox';
import type { RailScenario } from '../../sim/rail/types';
import { formatDollars } from '../format';
import { Portrait } from './Portrait';

const WORDS: Record<string, string> = {
  bald: 'Bald', short: 'Cropped', parted: 'Side parting', wild: 'Unruly', black: 'Black', brown: 'Brown', red: 'Red', grey: 'Grey', white: 'White',
  none: 'None', mustache: 'Moustache', muttonchops: 'Mutton chops', full: 'Full beard', goatee: 'Goatee', chincurtain: 'Chin curtain',
  top: 'Top hat', bowler: 'Bowler', cravat: 'Cravat', bowtie: 'Bow tie',
};

/** A multiplier as the change it makes, for the difficulty tooltips. */
const pct = (k: number) => (k === 1 ? 'as standard' : `${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%`);

export function TraitChips({ traits }: { traits: TraitId[] }) {
  return (
    <span className="trait-chips">
      {traits.map((t) => <span key={t} className="trait-chip" title={`${TRAITS[t].good} ${TRAITS[t].bad}`}>{TRAITS[t].label}</span>)}
    </span>
  );
}

/** Choose who to play: a baron of history, or one of your own making. */
export function NewGame({ scenario, onStart, onCancel }: { scenario: RailScenario; onStart: (o: NewGameOptions) => void; onCancel?: () => void }) {
  const [mode, setMode] = useState<'baron' | 'own'>('baron');
  const [difficulty, setDifficulty] = useState<Difficulty>('executive');
  const barons = playableBarons(scenario.barons);
  const [pick, setPick] = useState(barons[0]?.id ?? '');
  const [name, setName] = useState('');
  const [born, setBorn] = useState(1830);
  const homes = scenario.cities.filter((c) => c.population >= 40_000).sort((a, b) => b.population - a.population);
  const [home, setHome] = useState(homes[0]?.id ?? '');
  const [traits, setTraits] = useState<TraitId[]>([]);
  const [background, setBackground] = useState<BackgroundId>('heir');
  const [sandbox, setSandbox] = useState(false);
  const [arrive, setArrive] = useState(scenario.startYear);
  const [funds, setFunds] = useState(0);
  const [history, setHistory] = useState(true);
  const [ends, setEnds] = useState<number | null>(scenario.endYear);
  const [busy, setBusy] = useState(false);
  const rules: SandboxOptions | undefined = sandbox ? { startYear: mode === 'own' ? arrive : scenario.startYear, cash: funds || undefined, history, endYear: ends } : undefined;
  const late = sandbox && mode === 'own' && arrive > scenario.startYear;
  const begin = () => {
    const o: NewGameOptions = mode === 'baron' ? { baron: pick, difficulty, sandbox: rules } : { name, born, home, traits, portrait: face, background, difficulty, sandbox: rules };
    if (!late) return onStart(o);
    // Playing out the years before you arrive takes a few seconds, so say so first.
    setBusy(true);
    setTimeout(() => onStart(o), 30);
  };
  const [face, setFace] = useState<P>(DEFAULT_PORTRAIT);
  const toggle = (t: TraitId) => setTraits(traits.includes(t) ? traits.filter((x) => x !== t) : traits.length < MAX_TRAITS ? [...traits, t] : traits);
  const part = <K extends keyof P>(key: K, values: readonly P[K][], label: string) => (
    <label className="desk-row">
      <span>{label}</span>
      <select value={String(face[key])} onChange={(e) => setFace({ ...face, [key]: values.find((v) => String(v) === e.target.value)! })}>
        {values.map((v) => <option key={String(v)} value={String(v)}>{WORDS[String(v)] ?? (key === 'face' ? ['Lean', 'Square', 'Broad'][v as number] : ['Fair', 'Ruddy', 'Weathered'][v as number])}</option>)}
      </select>
    </label>
  );
  const chosen = barons.find((b) => b.id === pick);
  return (
    <div className="modal-back" role="presentation">
      <div className="modal new-game" role="dialog" aria-modal="true" aria-labelledby="new-game-title">
        <h2 id="new-game-title">{scenario.name}</h2>
        <p className="quiet small">{scenario.startYear} to {scenario.endYear}. Who are you?</p>
        <div className="segmented" role="tablist">
          <button role="tab" aria-selected={mode === 'baron'} className={mode === 'baron' ? 'active' : ''} onClick={() => setMode('baron')}>Play a baron of history</button>
          <button role="tab" aria-selected={mode === 'own'} className={mode === 'own' ? 'active' : ''} onClick={() => setMode('own')}>Make your own</button>
        </div>
        {mode === 'baron' ? (
          <>
            <ul className="plain baron-cards" role="radiogroup" aria-label="Barons">
              {barons.map((b) => {
                const roads = scenario.railroads.filter((r) => r.baron === b.id);
                return (
                  <li key={b.id}>
                    <button role="radio" aria-checked={pick === b.id} className={`baron-card${pick === b.id ? ' active' : ''}`} onClick={() => setPick(b.id)}>
                      <Portrait p={BARON_PORTRAITS[b.id] ?? DEFAULT_PORTRAIT} size={56} label={b.name} />
                      <span className="baron-card-text">
                        <strong>{b.name}</strong>
                        <span className="small quiet">{formatDollars(b.cash ?? 0)} · {roads.length ? `${roads.map((r) => r.short).join(', ')}, ${roads.reduce((s, r) => s + routeMiles(r), 0)} miles` : 'no roads'}</span>
                        <TraitChips traits={BARON_TRAITS[b.id] ?? []} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {chosen && (
              <div className="baron-pick small">
                <p>{chosen.blurb}</p>
                <ul className="plain">
                  {(BARON_TRAITS[chosen.id] ?? []).map((t) => <li key={t}><strong>{TRAITS[t].label}.</strong> {TRAITS[t].good} <span className="down">{TRAITS[t].bad}</span></li>)}
                </ul>
                <p className="quiet">You take over his roads, his shares and his fortune. He no longer plays against you, and history need not go the way it did.</p>
              </div>
            )}
          </>
        ) : (
          <div className="make-own">
            <div className="portrait-builder">
              <Portrait p={face} size={120} label="Your portrait" />
              <div>
                {part('face', [0, 1, 2] as const, 'Face')}
                {part('skin', [0, 1, 2] as const, 'Complexion')}
                {part('hair', HAIRS, 'Hair')}
                {part('hairColor', HAIR_COLORS, 'Colour')}
                {part('whiskers', WHISKERS, 'Whiskers')}
                {part('hat', HATS, 'Hat')}
                {part('collar', COLLARS, 'Neckwear')}
              </div>
            </div>
            <label className="desk-row"><span>Name</span><input value={name} maxLength={40} placeholder="Josiah Q. Harkness" onChange={(e) => setName(e.target.value)} /></label>
            <label className="desk-row"><span>Born</span>
              <select value={born} onChange={(e) => setBorn(Number(e.target.value))}>
                {Array.from({ length: 31 }, (_, i) => 1815 + i).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label className="desk-row"><span>Home</span>
              <select value={home} onChange={(e) => setHome(e.target.value)}>
                {homes.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
              </select>
            </label>
            <p className="small">Where did your money come from?</p>
            <ul className="plain background-cards" role="radiogroup" aria-label="Background">
              {BACKGROUND_IDS.map((id) => (
                <li key={id}>
                  <button type="button" role="radio" aria-checked={background === id} className={`background-card${background === id ? ' active' : ''}`} onClick={() => setBackground(id)}>
                    <strong>{BACKGROUNDS[id].label}</strong>
                    <span className="small quiet">{formatDollars(BACKGROUNDS[id].cash)}{BACKGROUNDS[id].backed ? ', mostly not yours' : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="baron-pick small">
              <p>{BACKGROUNDS[background].money}</p>
              <p>{BACKGROUNDS[background].edge} <span className="down">{BACKGROUNDS[background].catch}</span></p>
              <p className="quiet">With you from the first month: {BACKGROUNDS[background].cast.replace(/^./, (c) => c.toLowerCase())}</p>
            </div>
            <p className="small">Pick up to {MAX_TRAITS} traits ({traits.length} chosen). Each gives something and costs something.</p>
            <ul className="plain trait-list">
              {TRAIT_IDS.map((t) => (
                <li key={t}>
                  <label className="check small">
                    <input type="checkbox" checked={traits.includes(t)} disabled={!traits.includes(t) && traits.length >= MAX_TRAITS} onChange={() => toggle(t)} />
                    <span><strong>{TRAITS[t].label}.</strong> {TRAITS[t].good} <span className="down">{TRAITS[t].bad}</span></span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="quiet small">You start with no railroad and no wife. Living in a state makes its legislature a little kinder.</p>
          </div>
        )}
        <fieldset className="difficulty">
          <legend className="label">Difficulty</legend>
          <div className="segmented" role="radiogroup" aria-label="Difficulty">
            {DIFFICULTY_ORDER.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={difficulty === d} className={difficulty === d ? 'active' : ''} onClick={() => setDifficulty(d)}
                data-tip={`Earnings ${pct(DIFFICULTIES[d].revenue)}, building ${pct(DIFFICULTIES[d].build)}, risk of exposure and suits ${pct(DIFFICULTIES[d].legal)}`}>
                {DIFFICULTIES[d].label}
              </button>
            ))}
          </div>
          <p className="quiet small">{DIFFICULTIES[difficulty].blurb}</p>
        </fieldset>
        <fieldset className="sandbox">
          <legend className="label">Sandbox</legend>
          <label className="check small">
            <input type="checkbox" checked={sandbox} onChange={(e) => setSandbox(e.target.checked)} />
            <span>Set my own rules for this game</span>
          </label>
          {sandbox && (
            <>
              <label className="desk-row"><span>Arrive in</span>
                <select value={mode === 'own' ? arrive : scenario.startYear} disabled={mode !== 'own'} onChange={(e) => setArrive(Number(e.target.value))}>
                  {LATE_STARTS.map((n) => <option key={n} value={scenario.startYear + n}>January {scenario.startYear + n}{n ? `, ${n} years behind the barons` : ', with the barons'}</option>)}
                </select>
              </label>
              <label className="desk-row"><span>Ready money</span>
                <select value={funds} onChange={(e) => setFunds(Number(e.target.value))}>
                  <option value={0}>{mode === 'baron' ? 'What he had' : 'What your background gives'}</option>
                  {SANDBOX_FUNDS.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
                </select>
              </label>
              <label className="desk-row"><span>History</span>
                <select value={history ? 'on' : 'off'} onChange={(e) => setHistory(e.target.value === 'on')}>
                  <option value="on">The panics, fires and strikes of history, on their dates</option>
                  <option value="off">No history: only what the market and the weather bring</option>
                </select>
              </label>
              <label className="desk-row"><span>Play until</span>
                <select value={ends === null ? 'never' : String(ends)} onChange={(e) => setEnds(e.target.value === 'never' ? null : Number(e.target.value))}>
                  {LATE_ENDS.map((n) => <option key={n} value={scenario.endYear + n}>December {scenario.endYear + n}</option>)}
                  <option value="never">No end</option>
                </select>
              </label>
              <p className="quiet small">{mode !== 'own' ? 'A baron of history is at his desk from the first; make your own man to arrive late. ' : late ? 'The barons play out the years before you arrive, which takes a few seconds. ' : ''}With history off there is no Panic of 1873, but a boom can still end in one of its own making.</p>
            </>
          )}
        </fieldset>
        <div className="modal-actions">
          {onCancel && <button className="secondary" onClick={onCancel}>Cancel</button>}
          <button className="primary" autoFocus disabled={busy} onClick={begin}>
            {busy ? 'The barons are at work…' : mode === 'baron' ? `Play as ${chosen?.name ?? 'him'}` : 'Begin'}
          </button>
        </div>
      </div>
    </div>
  );
}
