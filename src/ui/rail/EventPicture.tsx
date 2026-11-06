import { PixelScene, type SceneId } from './PixelScenes';

const PREF_KEY = 'international-finance:rail:pictures';
const SEEN_KEY = 'international-finance:rail:pictures-seen';

export interface Picture {
  scene: SceneId;
  text: string;
}

export function loadPicturesOn(): boolean {
  try {
    return localStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function savePicturesOn(on: boolean): void {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off');
  } catch {
    // Only a convenience.
  }
}

/** The last month whose pictures were shown, so a reload doesn't show them again. */
export function picturedTurn(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY) ?? -1);
  } catch {
    return -1;
  }
}

export function markPictured(turn: number): void {
  try {
    localStorage.setItem(SEEN_KEY, String(turn));
  } catch {
    // Only a convenience.
  }
}

const SPEED_WORD: Record<number, string> = { 1: 'normal speed ▶', 2: 'fast ▶▶', 4: 'fastest ▶▶▶' };

const TITLES: Record<SceneId, string> = {
  charter: 'In the legislature', won: 'At the annual meeting', lost: 'At the annual meeting', merger: 'A consolidation',
  opened: 'The line is open', panic: 'Panic on Wall Street', strike: 'The men are out', wreck: 'A wreck on the line', fire: 'Fire',
  scandal: 'In the papers', court: 'In court', election: 'Election day', obituary: 'A death on Wall Street',
};

/** A big piece of news, with its picture. */
export function EventPicture({ pictures, onNext, resumeSpeed, onResume, picturesOn, setPicturesOn }: { pictures: Picture[]; onNext: () => void; resumeSpeed: number; onResume: () => void; picturesOn: boolean; setPicturesOn: (on: boolean) => void }) {
  const last = pictures.length === 1;
  const p = pictures[0]!;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal event-picture" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{TITLES[p.scene]}</h2>
        <div className="pixel-frame"><PixelScene scene={p.scene} label={TITLES[p.scene]} /></div>
        <p>{p.text}</p>
        <div className="modal-actions">
          <div className="picture-buttons">
            {last ? (
              <>
                <button className={resumeSpeed ? 'secondary' : 'primary'} autoFocus={!resumeSpeed} onClick={onNext}>Carry on, paused</button>
                {resumeSpeed > 0 && <button className="primary" autoFocus onClick={onResume}>Carry on at {SPEED_WORD[resumeSpeed] ?? 'speed'}</button>}
              </>
            ) : (
              <button className="primary" autoFocus onClick={onNext}>Next ({pictures.length - 1} more)</button>
            )}
          </div>
          <label className="check small"><input type="checkbox" checked={picturesOn} onChange={(e) => setPicturesOn(e.target.checked)} /> Pictures for big news</label>
        </div>
      </div>
    </div>
  );
}
