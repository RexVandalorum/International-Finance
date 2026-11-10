import { BARON_PORTRAITS } from '../../sim/rail/player';
import { BARON_TRAITS } from '../../sim/rail/traits';
import { Portrait } from './Portrait';
import { difficultyOf } from '../../sim/rail/difficulty';
import { TraitChips } from './NewGame';
import { useRef, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, railNetWorth, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { BIOGRAPHIES } from './biographies';
import { baronColor } from './selection';

// The game menu: start over, keep a copy of the game, or read about the rivals.

const SAVES_KEY = 'international-finance:rail:saves';
const MAX_SAVES = 6;

interface SavedGame {
  name: string;
  savedAt: string;
  year: number;
  month: number;
  worth: number;
  state: RailGameState;
}

function loadSaves(): SavedGame[] {
  try {
    const raw = localStorage.getItem(SAVES_KEY);
    return raw ? (JSON.parse(raw) as SavedGame[]) : [];
  } catch {
    return [];
  }
}

function storeSaves(saves: SavedGame[]): boolean {
  try {
    localStorage.setItem(SAVES_KEY, JSON.stringify(saves));
    return true;
  } catch {
    return false;
  }
}

const when = (g: { year: number; month: number }) => `${MONTH_NAMES[g.month - 1]} ${g.year}`;

export function GameMenu({ game, onNew, onLoad, onBiographies }: { game: RailGameState; onNew: () => void; onLoad: (g: RailGameState) => void; onBiographies: () => void }) {
  const [panel, setPanel] = useState<'save' | 'load' | 'new' | null>(null);
  const [saves, setSaves] = useState<SavedGame[]>(loadSaves);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const menu = useRef<HTMLDetailsElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  const open = (p: typeof panel) => {
    close();
    setNote('');
    setSaves(loadSaves());
    setName(`Game of ${when(game)}`);
    setPanel(p);
  };

  const save = () => {
    const entry: SavedGame = { name: name.trim() || `Game of ${when(game)}`, savedAt: new Date().toISOString(), year: game.year, month: game.month, worth: railNetWorth(game), state: game };
    const next = [entry, ...saves.filter((s) => s.name !== entry.name)].slice(0, MAX_SAVES);
    if (storeSaves(next)) {
      setSaves(next);
      setNote(`Saved as "${entry.name}".`);
    } else setNote('The browser has no room for another save. Delete one, or download the game as a file.');
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(game)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `trunk-line-wars-${game.year}-${String(game.month).padStart(2, '0')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const g = JSON.parse(await f.text()) as RailGameState;
      if (!g.companies || !g.scenarioId || typeof g.year !== 'number') throw new Error('not a game');
      onLoad(g);
      setPanel(null);
    } catch {
      setNote('That file is not a saved game.');
    }
  };
  const remove = (n: string) => {
    const next = saves.filter((s) => s.name !== n);
    storeSaves(next);
    setSaves(next);
  };

  return (
    <>
      <details className="game-menu" ref={menu}>
        <summary>Game <span aria-hidden="true">▾</span></summary>
        <div className="game-menu-pop" role="menu">
          <button role="menuitem" onClick={() => open('new')}>Start a new game</button>
          <button role="menuitem" onClick={() => open('save')}>Save the game</button>
          <button role="menuitem" onClick={() => open('load')}>Load a saved game</button>
          <button role="menuitem" onClick={() => { close(); onBiographies(); }}>Biographies of the barons</button>
          <p className="game-menu-note small quiet">Playing as {difficultyOf(game).label}. {difficultyOf(game).blurb}</p>
        </div>
      </details>
      {panel && (
        <div className="modal-back" role="presentation" onClick={(e) => e.target === e.currentTarget && setPanel(null)}>
          <div className="modal game-modal" role="dialog" aria-modal="true" aria-labelledby="game-modal-title">
            <button className="close" aria-label="Close" onClick={() => setPanel(null)}>×</button>
            {panel === 'new' && (
              <>
                <h2 id="game-modal-title">Start a New Game?</h2>
                <p>The game in progress, at {when(game)}, will be lost unless you save it first.</p>
                <div className="modal-actions">
                  <button className="primary" onClick={() => { onNew(); setPanel(null); }}>Choose who to play</button>
                  <button className="secondary" onClick={() => open('save')}>Save it first</button>
                </div>
              </>
            )}
            {panel === 'save' && (
              <>
                <h2 id="game-modal-title">Save the Game</h2>
                <p className="small quiet">The game also saves itself in this browser after every month. Saves made here are kept separately, up to {MAX_SAVES}, so you can go back to them.</p>
                <label className="field">Name
                  <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
                </label>
                <div className="modal-actions">
                  <button className="primary" onClick={save}>Save</button>
                  <button className="secondary" onClick={download}>Download as a file</button>
                </div>
                {note && <p className="small" role="status">{note}</p>}
              </>
            )}
            {panel === 'load' && (
              <>
                <h2 id="game-modal-title">Load a Saved Game</h2>
                {saves.length === 0 ? <p className="quiet small">No saved games in this browser yet.</p> : (
                  <ul className="plain save-list">
                    {saves.map((s) => (
                      <li key={s.name}>
                        <div>
                          <strong>{s.name}</strong>
                          <span className="quiet small"> · {when(s)}, worth {formatDollars(s.worth)} · saved {new Date(s.savedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="pool-actions">
                          <button className="link small" onClick={() => { onLoad(s.state); setPanel(null); }}>Load</button>
                          <button className="link small" onClick={() => remove(s.name)}>Delete</button>
                        </div>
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
          </div>
        </div>
      )}
    </>
  );
}

/** The rivals' lives: dates, roads, deeds and scandals, with room for a photograph. */
export function Biographies({ network, onClose }: { network: Network; onClose: () => void }) {
  const [pick, setPick] = useState(BIOGRAPHIES[0]!.id);
  const bio = BIOGRAPHIES.find((b) => b.id === pick)!;
  const baron = network.scenario.barons.find((b) => b.id === pick);
  const initials = (baron?.name ?? '').split(' ').filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('');
  return (
    <div className="modal-back" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal bio-modal" role="dialog" aria-modal="true" aria-labelledby="bio-title">
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="bio-title">The Barons</h2>
        <div className="bio-layout">
          <nav className="bio-index" aria-label="Barons">
            {BIOGRAPHIES.map((b) => {
              const who = network.scenario.barons.find((x) => x.id === b.id);
              return (
                <button key={b.id} className={b.id === pick ? 'active' : ''} aria-current={b.id === pick} onClick={() => setPick(b.id)}>
                  <span className="swatch" style={{ background: baronColor(network, b.id) }} />{who?.name ?? b.id}
                </button>
              );
            })}
          </nav>
          <article className="bio">
            <div className="bio-head">
              <figure className="bio-photo">
                {bio.photo ? <img src={bio.photo} alt={`Photograph of ${baron?.name}`} /> : BARON_PORTRAITS[pick] ? <Portrait p={BARON_PORTRAITS[pick]!} size={110} label={`Likeness of ${baron?.name}`} /> : <div className="bio-photo-empty" aria-label="Photograph to come">{initials}</div>}
              </figure>
              <div>
                <h3>{baron?.name}</h3>
                {BARON_TRAITS[pick] && <TraitChips traits={BARON_TRAITS[pick]!} />}
                <p className="small"><strong>Born</strong> {bio.born}</p>
                <p className="small"><strong>Died</strong> {bio.died}</p>
                <p className="small"><strong>Railroads</strong> {bio.roads.join(', ')}</p>
              </div>
            </div>
            {bio.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            <h4>Accomplishments</h4>
            <ul>{bio.accomplishments.map((a, i) => <li key={i}>{a}</li>)}</ul>
            <h4>Scandals</h4>
            <ul>{bio.scandals.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </article>
        </div>
      </div>
    </div>
  );
}
