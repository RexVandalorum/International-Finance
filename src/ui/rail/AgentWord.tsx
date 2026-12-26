import { NpcPortrait } from '../paint/NpcPortrait';
import { readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { useEffect, useState } from 'react';
import type { NewsFrom, RailNews } from '../../sim/rail/railGame';
import { SPEED_WORD } from './EventPopup';

// Word from the men in your pay. Each post in the Agents drawer, and the
// broker, has a box: ticked, his reports come up in a window that stops the
// clock on the day they arrive.

// Every box starts ticked: what is kept is the posts you have unticked, so a new post starts ticked too.
const KEY = 'international-finance:rail:agent-word-off';
export const FROM_LABEL: Record<NewsFrom, string> = {
  lobby: 'Your Lobbyist',
  press: 'Your Newspaper Man',
  detective: 'Your Detective',
  attorney: 'Your Attorney',
  wire: 'Your News Edge',
  manager: 'Your Manager',
  guards: 'Your Bodyguards',
  broker: 'Your Broker',
};

const ALL = Object.keys(FROM_LABEL) as NewsFrom[];

function loadOff(): NewsFrom[] {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(p) ? p.filter((x): x is NewsFrom => typeof x === 'string' && x in FROM_LABEL) : [];
  } catch {
    return [];
  }
}

/** The posts whose word stops the clock. Read fresh each time, so every box and the clock agree. */
export function loadAgentWord(): NewsFrom[] {
  const off = loadOff();
  return ALL.filter((f) => !off.includes(f));
}

function saveOff(list: NewsFrom[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Only a convenience.
  }
}

/** The items that come in on this day from a man whose word you asked to see at once. */
export function agentWordFor(news: RailNews[], day: number, on: NewsFrom[]): RailNews[] {
  if (!on.length) return [];
  return news.filter((n) => n.from && on.includes(n.from) && (n.day ?? 1) === day);
}

/** The box on a post: stop the clock when he sends word. */
export function AgentWordBox({ from }: { from: NewsFrom }) {
  const [on, setOn] = useState(() => loadAgentWord().includes(from));
  const flip = (v: boolean) => {
    const rest = loadOff().filter((x) => x !== from);
    saveOff(v ? rest : [...rest, from]);
    setOn(v);
  };
  return (
    <label className="agent-word check small" data-tip="Pause the game with a popup when he sends word" onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={on} aria-label={`Pause when ${FROM_LABEL[from].replace(/^Your /, 'your ').toLowerCase()} sends word`} onChange={(e) => flip(e.target.checked)} />
      Pause
    </label>
  );
}

/** The window that shows his word, one item at a time, with the clock stopped. */
export function AgentWordPopup({ queue, onNext, resumeSpeed, morePending = false, onResume }: {
  queue: RailNews[]; onNext: () => void; resumeSpeed: number; morePending?: boolean; onResume: () => void;
}) {
  const n = queue[0]!;
  const last = queue.length === 1;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onNext(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onNext]);
  return (
    <div className="modal-back popup-back" role="presentation">
      <div className="popup90 agent-word-popup" role="dialog" aria-modal="true" aria-labelledby="agent-word-title">
        <div className="popup90-plate">
          <h2 id="agent-word-title">{FROM_LABEL[n.from!]}</h2>
        </div>
        <div className="popup90-paper">
          <div className="portrait-correspondence"><NpcPortrait portrait={readPaintedPortrait(n.reporterPortrait)} size={72} representative /><p>{n.text}</p></div>
        </div>
        <div className="popup90-buttons">
          {!last ? (
            <button className="bevel primary" autoFocus onClick={onNext}>Next ({queue.length - 1} more)</button>
          ) : (
            <>
              <button className="bevel" autoFocus={!resumeSpeed} onClick={onNext}>Carry on, paused</button>
              {resumeSpeed > 0 && <button className="bevel primary" autoFocus onClick={onResume}>{morePending ? 'Review next notice' : `Carry on at ${SPEED_WORD[resumeSpeed] ?? 'speed'}`}</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
