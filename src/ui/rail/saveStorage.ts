// The versioned keys leave pre-versioning saves intact for old builds. The
// previous valid autosave is rotated at a month/game boundary, not every trade.
import { makeSave, parseSave, readSave, saveMessage, SaveError, stringifySave } from '../../sim/rail/saveGame';
import type { RailGameState } from '../../sim/rail/railGame';

export const AUTO_KEY = 'international-finance:rail:save:v7';
export const V6_AUTO_KEY = 'international-finance:rail:save:v6';
export const V5_AUTO_KEY = 'international-finance:rail:save:v5';
export const V4_AUTO_KEY = 'international-finance:rail:save:v4';
export const V3_AUTO_KEY = 'international-finance:rail:save:v3';
export const V2_AUTO_KEY = 'international-finance:rail:save:v2';
export const V1_AUTO_KEY = 'international-finance:rail:save:v1';
export const BACKUP_KEY = 'international-finance:rail:backup:v7';
export const V6_BACKUP_KEY = 'international-finance:rail:backup:v6';
export const V5_BACKUP_KEY = 'international-finance:rail:backup:v5';
export const V4_BACKUP_KEY = 'international-finance:rail:backup:v4';
export const V3_BACKUP_KEY = 'international-finance:rail:backup:v3';
export const V2_BACKUP_KEY = 'international-finance:rail:backup:v2';
export const V1_BACKUP_KEY = 'international-finance:rail:backup:v1';
export const RECOVERY_KEY = 'international-finance:rail:damaged:v7';
export const LEGACY_AUTO_KEY = 'international-finance:rail:v6';
export const SLOTS_KEY = 'international-finance:rail:saves:v7';
export const V6_SLOTS_KEY = 'international-finance:rail:saves:v6';
export const V5_SLOTS_KEY = 'international-finance:rail:saves:v5';
export const V4_SLOTS_KEY = 'international-finance:rail:saves:v4';
export const V3_SLOTS_KEY = 'international-finance:rail:saves:v3';
export const V2_SLOTS_KEY = 'international-finance:rail:saves:v2';
export const V1_SLOTS_KEY = 'international-finance:rail:saves:v1';
export const LEGACY_SLOTS_KEY = 'international-finance:rail:saves';
export const MAX_SAVES = 6;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface AutoSave { state: RailGameState | null; notice?: string }
export interface SavedGame { name: string; savedAt: string; year: number; month: number; worth: number; state: RailGameState }
export interface Slots { saves: SavedGame[]; notice?: string }

const storageError = 'Browser save storage is unavailable or full. Download the game as a file to keep a copy.';
const backupError = 'The current game was saved, but the browser could not keep a previous autosave. Download a separate file as a backup.';

function browserStorage(): StorageLike { return globalThis.localStorage; }

export function loadAutoSave(storage?: StorageLike): AutoSave {
  try {
    const s = storage ?? browserStorage();
    const raw = s.getItem(AUTO_KEY) ?? s.getItem(V6_AUTO_KEY) ?? s.getItem(V5_AUTO_KEY) ?? s.getItem(V4_AUTO_KEY) ?? s.getItem(V3_AUTO_KEY) ?? s.getItem(V2_AUTO_KEY) ?? s.getItem(V1_AUTO_KEY) ?? s.getItem(LEGACY_AUTO_KEY);
    if (raw !== null) {
      try { return { state: parseSave(raw) }; }
      catch (err) {
        const reason = saveMessage(err);
        // A save from a future version is not a corrupt save and should not
        // be replaced by a previous month in an older build.
        if (err instanceof SaveError && err.unsupported) return { state: null, notice: reason + ' The original save has been kept.' };
        try {
          const backup = s.getItem(BACKUP_KEY) ?? s.getItem(V6_BACKUP_KEY) ?? s.getItem(V5_BACKUP_KEY) ?? s.getItem(V4_BACKUP_KEY) ?? s.getItem(V3_BACKUP_KEY) ?? s.getItem(V2_BACKUP_KEY) ?? s.getItem(V1_BACKUP_KEY);
          if (backup !== null) return { state: parseSave(backup), notice: reason + ' Recovered the previous autosave; review the game date before continuing.' };
        } catch { /* The original is kept even if the backup is bad too. */ }
        return { state: null, notice: reason + ' No usable backup was found. The original save has been kept.' };
      }
    }
    const backup = s.getItem(BACKUP_KEY) ?? s.getItem(V6_BACKUP_KEY) ?? s.getItem(V5_BACKUP_KEY) ?? s.getItem(V4_BACKUP_KEY) ?? s.getItem(V3_BACKUP_KEY) ?? s.getItem(V2_BACKUP_KEY) ?? s.getItem(V1_BACKUP_KEY);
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
    const previous = stored ?? s.getItem(V6_AUTO_KEY) ?? s.getItem(V5_AUTO_KEY) ?? s.getItem(V4_AUTO_KEY) ?? s.getItem(V3_AUTO_KEY) ?? s.getItem(V2_AUTO_KEY) ?? s.getItem(V1_AUTO_KEY) ?? s.getItem(LEGACY_AUTO_KEY);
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
          try { s.setItem(RECOVERY_KEY, previous); } catch { return 'The damaged autosave could not be preserved. Autosaving is paused; download this game as a file.'; }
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
    const raw = s.getItem(BACKUP_KEY) ?? s.getItem(V6_BACKUP_KEY) ?? s.getItem(V5_BACKUP_KEY) ?? s.getItem(V4_BACKUP_KEY) ?? s.getItem(V3_BACKUP_KEY) ?? s.getItem(V2_BACKUP_KEY) ?? s.getItem(V1_BACKUP_KEY);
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
    const raw = s.getItem(SLOTS_KEY) ?? s.getItem(V6_SLOTS_KEY) ?? s.getItem(V5_SLOTS_KEY) ?? s.getItem(V4_SLOTS_KEY) ?? s.getItem(V3_SLOTS_KEY) ?? s.getItem(V2_SLOTS_KEY) ?? s.getItem(V1_SLOTS_KEY) ?? s.getItem(LEGACY_SLOTS_KEY);
    if (raw === null) return { saves: [] };
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) throw new SaveError('Invalid save list.');
    const saves: SavedGame[] = [];
    let rejected = 0;
    for (const entry of data) {
      try { saves.push(slot(entry)); } catch { rejected++; }
    }
    return { saves, ...(rejected ? { notice: rejected + ' saved game slot(s) could not be read. Browser slots are read-only to protect the original data; valid saves can still be loaded and downloaded.' } : {}) };
  } catch {
    return { saves: [], notice: 'The browser save list could not be read. It has been kept; download games as files instead.' };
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
