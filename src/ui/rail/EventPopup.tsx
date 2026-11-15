import { useEffect, useState } from 'react';
import type { PopId, RailNews } from '../../sim/rail/railGame';
import { PixelScene, type SceneId } from './PixelScenes';

// The biggest news comes as a picture in a window of its own, and the clock
// stops until you close it. Which kinds come this way is yours to choose.

export type PopGroup = 'personal' | 'law' | 'politics' | 'business' | 'markets' | 'economy' | 'milestones';

export const GROUP_LABEL: Record<PopGroup, string> = {
  personal: 'Personal life', law: 'Law and scandal', politics: 'Politics', business: 'Your railroads',
  markets: 'Markets', economy: 'The economy', milestones: 'Milestones',
};

const GROUP_HINT: Record<PopGroup, string> = {
  personal: 'Your wedding, a child born, a mansion or a Newport cottage bought.',
  law: 'Suits, warrants, arrest, a committee looking into you or your construction company, and being shot.',
  politics: 'Your charters granted or refused, and election day when you have backed candidates.',
  business: 'Winning or losing the chair of a road, a line opened, a road of yours in receivership, wrecks and strikes on your lines.',
  markets: 'A margin call that sells you out.',
  economy: 'Panics on Wall Street.',
  milestones: 'Your first million, ten millions and fifty, and heading the list of great fortunes.',
};

interface Pop {
  group: PopGroup;
  scene: SceneId;
  /** The plate over the picture. */
  title: string;
  /** The headline under it. */
  headline: string;
  /** About you, rather than the country at large. */
  mine: boolean;
}

export const POPS: Record<PopId, Pop> = {
  wedding: { group: 'personal', scene: 'wedding', title: 'A Wedding', headline: 'Married at Grace Church', mine: true },
  birth: { group: 'personal', scene: 'birth', title: 'A Birth', headline: 'An heir in the nursery', mine: true },
  mansion: { group: 'personal', scene: 'mansion', title: 'A Great House', headline: 'Society comes to call', mine: true },
  suit: { group: 'law', scene: 'court', title: 'In Court', headline: 'The shareholders sue', mine: true },
  warrant: { group: 'law', scene: 'warrant', title: 'A Warrant', headline: 'Wanted by the sheriff', mine: true },
  arrest: { group: 'law', scene: 'jail', title: 'Arrested', headline: 'A week in Ludlow Street', mine: true },
  inquiry: { group: 'law', scene: 'hearing', title: 'The Inquiry', headline: 'Called before the committee', mine: true },
  shot: { group: 'law', scene: 'shot', title: 'Shot', headline: 'Murder on the hotel stairs', mine: true },
  charter: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your charter is granted', mine: true },
  charterLost: { group: 'politics', scene: 'charter', title: 'In the Legislature', headline: 'Your charter is refused', mine: true },
  election: { group: 'politics', scene: 'election', title: 'Election Day', headline: 'The votes are counted', mine: true },
  won: { group: 'business', scene: 'won', title: 'The Annual Meeting', headline: 'You take the chair', mine: true },
  lost: { group: 'business', scene: 'lost', title: 'The Annual Meeting', headline: 'You lose the chair', mine: true },
  opened: { group: 'business', scene: 'opened', title: 'The Line Is Open', headline: 'The first train runs', mine: true },
  receiver: { group: 'business', scene: 'court', title: 'Receivership', headline: 'A receiver takes your road', mine: true },
  wreck: { group: 'business', scene: 'wreck', title: 'A Wreck', headline: 'Disaster on your line', mine: true },
  strike: { group: 'business', scene: 'strike', title: 'The Men Are Out', headline: 'Strike on your road', mine: true },
  margin: { group: 'markets', scene: 'margin', title: 'Margin Call', headline: 'Sold out by your broker', mine: true },
  panic: { group: 'economy', scene: 'panic', title: 'Panic', headline: 'Wall Street in a panic', mine: false },
  fortune: { group: 'milestones', scene: 'fortune', title: 'A Fortune', headline: 'A new rich man', mine: true },
  richest: { group: 'milestones', scene: 'richest', title: 'The Richest Man', headline: 'At the head of the list', mine: true },
};

export interface PopPrefs {
  /** The master switch: off, no pictures at all, and the news goes only to the Gazette and the tape. */
  on: boolean;
  /** Groups switched off. */
  off: PopGroup[];
  /** Leave out events that are not about you. */
  mineOnly: boolean;
}

const KEY = 'international-finance:rail:popups';
const DEFAULT: PopPrefs = { on: true, off: [], mineOnly: false };

function load(): PopPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PopPrefs> | null;
    if (!p) return DEFAULT;
    return { on: p.on !== false, off: Array.isArray(p.off) ? p.off.filter((g): g is PopGroup => g in GROUP_LABEL) : [], mineOnly: !!p.mineOnly };
  } catch {
    return DEFAULT;
  }
}

export function usePopPrefs() {
  const [prefs, setState] = useState(load);
  const set = (p: PopPrefs) => {
    setState(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      // Only a convenience.
    }
  };
  return [prefs, set] as const;
}

/** Whether this item comes as a picture, given the player's choices. */
export function popsUp(n: RailNews, prefs: PopPrefs): boolean {
  if (!n.pop || !prefs.on) return false;
  const pop = POPS[n.pop];
  if (!pop || prefs.off.includes(pop.group)) return false;
  return !prefs.mineOnly || pop.mine;
}

export const SPEED_WORD: Record<number, string> = { 0.5: 'slow speed', 1: 'normal speed', 2: 'fast speed', 4: 'fastest speed' };

/** One big event, with its picture, in a bevelled window. */
export function EventPopup({ queue, onNext, resumeSpeed, onResume, onSettings }: {
  queue: RailNews[]; onNext: () => void; resumeSpeed: number; onResume: () => void; onSettings: () => void;
}) {
  const n = queue[0]!;
  const pop = POPS[n.pop!];
  const last = queue.length === 1;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.popup90-settings')) return;
      onNext();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onNext]);
  return (
    <div className="modal-back popup-back" role="presentation">
      <div className="popup90" role="dialog" aria-modal="true" aria-labelledby="popup-title">
        <div className="popup90-plate">
          <h2 id="popup-title">{pop.title}</h2>
          <button type="button" className="popup90-gear" aria-label="Choose which events come as pictures" data-tip="Which events come as pictures" onClick={onSettings}>⚙</button>
        </div>
        <div className="popup90-picture"><PixelScene scene={pop.scene} label={pop.title} /></div>
        <div className="popup90-paper">
          <h3>{pop.headline}</h3>
          <p>{n.text}</p>
        </div>
        <div className="popup90-buttons">
          {!last ? (
            <button className="bevel primary" autoFocus onClick={onNext}>Next ({queue.length - 1} more)</button>
          ) : (
            <>
              <button className="bevel" autoFocus={!resumeSpeed} onClick={onNext}>Carry on, paused</button>
              {resumeSpeed > 0 && <button className="bevel primary" autoFocus onClick={onResume}>Carry on at {SPEED_WORD[resumeSpeed] ?? 'speed'}</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The menu of which events come as pictures. */
export function PopupSettings({ prefs, setPrefs, onClose }: { prefs: PopPrefs; setPrefs: (p: PopPrefs) => void; onClose: () => void }) {
  const groups = Object.keys(GROUP_LABEL) as PopGroup[];
  const flip = (g: PopGroup, on: boolean) => setPrefs({ ...prefs, off: on ? prefs.off.filter((x) => x !== g) : [...prefs.off, g] });
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-back popup-back" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="popup90 popup90-settings" role="dialog" aria-modal="true" aria-labelledby="popup-settings-title">
        <div className="popup90-plate">
          <h2 id="popup-settings-title">Event Pictures</h2>
          <button type="button" className="popup90-gear" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="popup90-paper">
          <label className="check popup90-master"><input type="checkbox" checked={prefs.on} onChange={(e) => setPrefs({ ...prefs, on: e.target.checked })} /> Show pictures for big events</label>
          <p className="quiet small">Each picture stops the clock until you close it. Switched off, the news still comes over the tape and into the Gazette.</p>
          <fieldset disabled={!prefs.on} className="popup90-groups">
            {groups.map((g) => (
              <label key={g} className="check">
                <input type="checkbox" checked={!prefs.off.includes(g)} onChange={(e) => flip(g, e.target.checked)} />
                <span><strong>{GROUP_LABEL[g]}</strong><span className="quiet small"> {GROUP_HINT[g]}</span></span>
              </label>
            ))}
            <label className="check"><input type="checkbox" checked={prefs.mineOnly} onChange={(e) => setPrefs({ ...prefs, mineOnly: e.target.checked })} /> <span><strong>Only events involving me</strong><span className="quiet small"> Leaves out the panics.</span></span></label>
          </fieldset>
        </div>
        <div className="popup90-buttons"><button className="bevel primary" onClick={onClose}>Done</button></div>
      </div>
    </div>
  );
}
