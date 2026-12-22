// Only the current version's saves are kept. The previous valid autosave is rotated at a month/game boundary, not every trade.
import { makeSave, parseSave, readSave, saveMessage, SaveError, stringifySave } from '../../sim/rail/saveGame';
import type { RailGameState } from '../../sim/rail/railGame';

export const AUTO_KEY = 'international-finance:rail:save:v7';
export const BACKUP_KEY = 'international-finance:rail:backup:v7';
export const RECOVERY_KEY = 'international-finance:rail:damaged:v7';
export const SLOTS_KEY = 'international-finance:rail:saves:v7';
export const MAX_SAVES = 6;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Where earlier versions of the game kept their saves. Nothing reads them now, and they fill the browser's small allowance. */
const OLD_KEYS = [
  'international-finance:rail:v6', 'international-finance:rail:saves',
  ...[1, 2, 3, 4, 5, 6].flatMap((v) => ['save', 'backup', 'saves', 'damaged'].map((k) => `international-finance:rail:${k}:v${v}`)),
];
export function clearOldSaves(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    const s = storage ?? globalThis.localStorage;
    for (const k of OLD_KEYS) s.removeItem(k);
  } catch {
    // Storage can be unavailable. There is nothing to clear then.
  }
}

export interface AutoSave { state: RailGameState | null; notice?: string }
export interface SavedGame { name: string; savedAt: string; year: number; month: number; worth: number; state: RailGameState }
export interface Slots { saves: SavedGame[]; notice?: string }

const storageError = 'Browser save storage is unavailable or full. Download the game as a file to keep a copy.';
const backupError = 'The current game was saved, but the browser could not keep a previous autosave. Download a separate file as a backup.';

function browserStorage(): StorageLike { return globalThis.localStorage; }

export function loadAutoSave(storage?: StorageLike): AutoSave {
  try {
    const s = storage ?? browserStorage();
    const raw = s.getItem(AUTO_KEY);
    if (raw !== null) {
      try { return { state: parseSave(raw) }; }
      catch (err) {
        const reason = saveMessage(err);
        // A save from a future version is not a corrupt save and should not
        // be replaced by a previous month in an older build.
        if (err instanceof SaveError && err.unsupported) return { state: null, notice: reason + ' The original save has been kept.' };
        try {
          const backup = s.getItem(BACKUP_KEY);
          if (backup !== null) return { state: parseSave(backup), notice: reason + ' Recovered the previous autosave. Review the game date before continuing.' };
        } catch { /* The original is kept even if the backup is bad too. */ }
        return { state: null, notice: reason + ' No usable backup was found. The original save has been kept.' };
      }
    }
    const backup = s.getItem(BACKUP_KEY);
    if (backup !== null) return { state: parseSave(backup), notice: 'Recovered the previous autosave. Review the game date before continuing.' };
    return { state: null };
  } catch (err) {
    return { state: null, notice: err instanceof SaveError ? saveMessage(err) : storageError };
  }
}

/** No writes happen during startup; the player can choose to continue, load or
 * start a game. A corrupt versioned autosave is quarantined before replacement;
 * newer-format autosaves are never overwritten. */
export function writeAutoSave(state: RailGameState, storage?: StorageLike): string | undefined {
  try {
    const raw = stringifySave(state);
    const s = storage ?? browserStorage();
    const stored = s.getItem(AUTO_KEY);
    const previous = stored;
    let warning: string | undefined;
    if (previous !== null && previous !== raw) {
      let old: RailGameState | undefined;
      try { old = parseSave(previous); }
      catch (err) {
        if (err instanceof SaveError && err.unsupported) return saveMessage(err) + ' Autosaving is paused to protect that save. Download this game as a file.';
        if (stored !== null) {
          const damaged = s.getItem(RECOVERY_KEY);
          if (damaged !== null && damaged !== previous) return 'Another damaged autosave is already preserved. Autosaving is paused to protect both copies. Download this game as a file.';
          // Do not replace the damaged data if it cannot be preserved.
          try { s.setItem(RECOVERY_KEY, previous); } catch { return 'The damaged autosave could not be preserved. Autosaving is paused. Download this game as a file.'; }
        }
      }
      if (old && (old.scenarioId !== state.scenarioId || old.seed !== state.seed || old.year !== state.year || old.month !== state.month)) {
        try { s.setItem(BACKUP_KEY, previous); } catch { warning = backupError; }
      }
    }
    if (stored !== raw) s.setItem(AUTO_KEY, raw);
    return warning;
  } catch (err) {
    return err instanceof SaveError ? saveMessage(err) + ' The previous autosave has been kept. Download an earlier valid save if needed.' : storageError;
  }
}

export function previousAutosave(storage?: StorageLike): AutoSave {
  try {
    const s = storage ?? browserStorage();
    const raw = s.getItem(BACKUP_KEY);
    return { state: raw === null ? null : parseSave(raw) };
  } catch (err) { return { state: null, notice: saveMessage(err) }; }
}

function slot(value: unknown): SavedGame {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new SaveError('Invalid save slot.');
  const s = value as Record<string, unknown>;
  if (typeof s.name !== 'string' || !s.name.trim() || typeof s.savedAt !== 'string' || !Number.isFinite(Date.parse(s.savedAt)) ||
      typeof s.worth !== 'number' || !Number.isFinite(s.worth)) throw new SaveError('Invalid save slot details.');
  const state = readSave(s.state);
  return { name: s.name, savedAt: s.savedAt, worth: s.worth, year: state.year, month: state.month, state };
}

export function loadSlots(storage?: StorageLike): Slots {
  try {
    const s = storage ?? browserStorage();
    const raw = s.getItem(SLOTS_KEY);
    if (raw === null) return { saves: [] };
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) throw new SaveError('Invalid save list.');
    const saves: SavedGame[] = [];
    let rejected = 0;
    for (const entry of data) {
      try { saves.push(slot(entry)); } catch { rejected++; }
    }
    return { saves, ...(rejected ? { notice: (rejected === 1 ? 'One saved game' : rejected + ' saved games') + ' could not be read. The save list is locked to protect the originals, and the good saves can still be loaded and downloaded.' } : {}) };
  } catch {
    return { saves: [], notice: 'The browser save list could not be read. It has been kept. Download games as files instead.' };
  }
}

export function storeSlots(saves: SavedGame[], storage?: StorageLike): string | undefined {
  try {
    const s = storage ?? browserStorage();
    // Do not erase an unreadable or newer-version slot when saving another.
    const old = loadSlots(s);
    if (old.notice) return old.notice;
    s.setItem(SLOTS_KEY, JSON.stringify(saves.map(g => ({ ...g, state: makeSave(g.state) }))));
    return undefined;
  } catch (err) { return err instanceof SaveError ? saveMessage(err) : storageError; }
}
