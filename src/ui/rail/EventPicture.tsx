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

const TITLES: Record<SceneId, string> = {
  charter: 'In the legislature', won: 'At the annual meeting', lost: 'At the annual meeting', merger: 'A consolidation',
  opened: 'The line is open', panic: 'Panic on Wall Street', strike: 'The men are out', wreck: 'A wreck on the line', fire: 'Fire',
  scandal: 'In the papers', court: 'In court', election: 'Election day', obituary: 'A death on Wall Street',
};

/** A big piece of news, with its picture. */
export function EventPicture({ pictures, onNext, picturesOn, setPicturesOn }: { pictures: Picture[]; onNext: () => void; picturesOn: boolean; setPicturesOn: (on: boolean) => void }) {
  const p = pictures[0]!;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal event-picture" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{TITLES[p.scene]}</h2>
        <div className="pixel-frame"><PixelScene scene={p.scene} label={TITLES[p.scene]} /></div>
        <p>{p.text}</p>
        <div className="modal-actions">
          <button className="primary" autoFocus onClick={onNext}>{pictures.length > 1 ? `Next (${pictures.length - 1} more)` : 'Carry on'}</button>
          <label className="check small"><input type="checkbox" checked={picturesOn} onChange={(e) => setPicturesOn(e.target.checked)} /> Pictures for big news</label>
        </div>
      </div>
    </div>
  );
}
