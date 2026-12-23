import { useEffect, useRef, useState } from 'react';
import { MapStyleOptions, ThemeOptions } from './Options';
import { Icon } from './Icons';
import type { Network } from '../../sim/rail/network';
import type { RailScenario } from '../../sim/rail/types';
import { HistoryPages } from './History';
import { MONTH_NAMES, railNetWorth, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { parseSave, saveMessage, stringifySave } from '../../sim/rail/saveGame';
import { loadSlots, MAX_SAVES, previousAutosave, storeSlots, type SavedGame } from './saveStorage';

// The game menu: start over, keep a copy of the game, or read about the rivals.

const when = (g: RailGameState) => `${g.clock.day} ${MONTH_NAMES[g.month - 1]} ${g.year}`;

export function GameMenu({ game, snapshot, saveNotice, onNew, onLoad, onBiographies, onPictures, onMain }: { game: RailGameState; snapshot: () => RailGameState | null; saveNotice?: string; onNew: () => void; onLoad: (g: RailGameState) => void; onBiographies: () => void; onPictures: () => void; onMain: () => void }) {
  const [panel, setPanel] = useState<'save' | 'load' | 'new' | 'options' | null>(null);
  const [slots, setSlots] = useState(() => ({ saves: [] as SavedGame[], notice: undefined as string | undefined }));
  const saves = slots.saves;
  const [backup, setBackup] = useState<RailGameState | null>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const menu = useRef<HTMLDetailsElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  // The menu folds away on Esc or a click anywhere else, as a menu should.
  useEffect(() => {
    const away = (e: Event) => {
      const m = menu.current;
      if (!m?.open) return;
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !m.contains(e.target as Node)) {
        m.open = false;
        if (e instanceof KeyboardEvent) e.stopPropagation();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', away, true);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', away, true);
    };
  }, []);
  const open = (p: typeof panel) => {
    close();
    setNote('');
    const loaded = loadSlots();
    setSlots({ saves: loaded.saves, notice: loaded.notice });
    setBackup(previousAutosave().state);
    setName(`Game of ${when(game)}`);
    setPanel(p);
  };

  const save = () => {
    const game = snapshot();
    if (!game) { setNote('The month is settling. Wait for the new date before saving.'); return; }
    const entry: SavedGame = { name: name.trim() || `Game of ${when(game)}`, savedAt: new Date().toISOString(), year: game.year, month: game.month, worth: railNetWorth(game), state: game };
    const loaded = loadSlots();
    if (loaded.notice) { setNote(loaded.notice); return; }
    const next = [entry, ...loaded.saves.filter((s) => s.name !== entry.name)].slice(0, MAX_SAVES);
    const error = storeSlots(next);
    if (error) setNote(error);
    else {
      setSlots({ saves: next, notice: undefined });
      setNote('Saved as "' + entry.name + '".');
    }
  };
  const download = () => {
    const game = snapshot();
    if (!game) { setNote('The month is settling. Wait for the new date before saving.'); return; }
    try {
      const blob = new Blob([stringifySave(game)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'iron-barons-' + game.year + '-' + String(game.month).padStart(2, '0') + '-' + String(game.clock.day).padStart(2, '0') + '.json';
      a.click();
      const url = a.href;
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setNote(saveMessage(err)); }
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    try {
      const g = parseSave(await f.text());
      onLoad(g);
      setPanel(null);
    } catch (err) {
      setNote(saveMessage(err));
    } finally { if (file.current) file.current.value = ''; }
  };
  const remove = (n: string) => {
    const loaded = loadSlots();
    if (loaded.notice) { setNote(loaded.notice); return; }
    const next = loaded.saves.filter((s) => s.name !== n);
    const error = storeSlots(next);
    if (error) setNote(error);
    else setSlots({ saves: next, notice: undefined });
  };

  return (
    <>
      <details className="game-menu" ref={menu}>
        <summary aria-label={saveNotice ? "Game menu, with a save warning" : "Game menu"} data-tip={saveNotice ?? "Game menu to save, load and set options"}><Icon name="menu" size={18} />{saveNotice && <strong aria-hidden="true">!</strong>}</summary>
        <div className="game-menu-pop" role="menu">
          {saveNotice && <p className="small" role="status">{saveNotice}</p>}
          <button role="menuitem" onClick={() => open('new')}>Start a new game</button>
          <button role="menuitem" onClick={() => open('save')}>Save the game</button>
          <button role="menuitem" onClick={() => open('load')}>Load a saved game</button>
          <button role="menuitem" onClick={() => { close(); onBiographies(); }}>History of the barons and railroads</button>
          <button role="menuitem" onClick={() => { close(); onPictures(); }}>Event pictures…</button>
          <button role="menuitem" onClick={() => open('options')}>Options…</button>
          <button role="menuitem" onClick={() => { close(); onMain(); }}>Main menu</button>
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
                  <button className="primary" onClick={() => { onNew(); setPanel(null); }}>Choose a new game</button>
                  <button className="secondary" onClick={() => open('save')}>Save it first</button>
                </div>
              </>
            )}
            {panel === 'options' && (
              <>
                <h2 id="game-modal-title">Options</h2>
                <MapStyleOptions />
                <ThemeOptions />
              </>
            )}
            {panel === 'save' && (
              <>
                <h2 id="game-modal-title" data-tip={`The game also saves itself in this browser after every month. Saves made here are kept separately, up to ${MAX_SAVES}, so you can go back to them.`}>Save the Game</h2>
                <label className="field">Name
                  <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
                </label>
                <div className="modal-actions">
                  <button className="primary" disabled={!!slots.notice} onClick={save}>Save</button>
                  <button className="secondary" onClick={download}>Download as a file</button>
                </div>
                {slots.notice && <p className="small" role="status">{slots.notice}</p>}
                {saveNotice && <p className="small" role="status">{saveNotice}</p>}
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
                          <span className="quiet small"> · {when(s.state)}, worth {formatDollars(s.worth)} · saved {new Date(s.savedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="pool-actions">
                          <button className="link small" onClick={() => { onLoad(s.state); setPanel(null); }}>Load</button>
                          <button className="link small" disabled={!!slots.notice} onClick={() => remove(s.name)}>Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {slots.notice && <p className="small" role="status">{slots.notice}</p>}
                {backup && <p><button className="secondary" onClick={() => { onLoad(backup); setPanel(null); }}>Restore previous autosave ({when(backup)})</button></p>}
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

/** The History pages, opened from a game in progress. */
export function Biographies({ network, scenario, onClose }: { network: Network; scenario: RailScenario; onClose: () => void }) {
  return (
    <div className="modal-back" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal bio-modal" role="dialog" aria-modal="true" aria-labelledby="bio-title">
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="bio-title">History</h2>
        <HistoryPages network={network} scenario={scenario} />
      </div>
    </div>
  );
}
