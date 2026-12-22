import { useEffect, useRef, useState } from 'react';
import { daysIn } from '../../sim/rail/calendar';
export { daysIn } from '../../sim/rail/calendar';
import type { RailNews } from '../../sim/rail/railGame';
import { PauseGate, PAUSE_LABEL, softPause, SPEEDS, type Speed, type PauseReason } from './pauseGate';
export { SPEEDS, type Speed } from './pauseGate';

// The UI controls pacing only. The simulation owns every committed day.

const speedName = (s: Speed) => (s === 0.5 ? '½×' : `${s}×`);

/** Milliseconds a simulated day takes at 1×, excluding processing time. */
const DAY_MS = 750;
const PREFS_KEY = 'international-finance:rail:clock';

/** The first piece of news big enough to stop the clock for, or null. */
export function urgentNews(news: RailNews[]): RailNews | null {
  return (
    news.find((n) => n.kind === 'scandal' || n.kind === 'event' || n.kind === 'control') ??
    // Other barons' charter applications are routine; strikes, raids and wrecks are not.
    news.find((n) => n.kind !== 'building' && /strike|raid|rate war|majority|charter|receiver|wreck|collision|vote/i.test(n.text)) ??
    null
  );
}

function loadAutoPause(): boolean {
  try {
    return localStorage.getItem(PREFS_KEY) !== 'no-autopause';
  } catch {
    return true;
  }
}

/**
 * Request one day after the previous committed day renders. A slow worker or
 * hidden tab never creates a backlog. Always start paused; the date comes
 * from the saved simulation, not from an interval counter.
 */
export function useClock(opts: { year: number; month: number; day: number; finished: boolean; busy?: boolean; revision: unknown; onDay: () => void }) {
  const gate = useRef(new PauseGate()).current;
  const [, redraw] = useState(0);
  const publish = () => redraw(n => n + 1);
  const sync = (reasons: readonly PauseReason[], acknowledge: (reason: PauseReason) => void) => {
    ack.current = acknowledge;
    const before = [gate.speed, gate.resumeSpeed, ...gate.reasons].join(',');
    gate.sync(reasons);
    if (before !== [gate.speed, gate.resumeSpeed, ...gate.reasons].join(',')) publish();
  };
  const ack = useRef<(reason: PauseReason) => void>(() => {});
  const speed = gate.speed;
  const lastSpeed = gate.lastSpeed;
  const [autoPause, setAutoPauseState] = useState(loadAutoPause);
  const [visible, setVisible] = useState(() => !document.hidden);
  const onDay = useRef(opts.onDay);
  onDay.current = opts.onDay;
  const days = daysIn(opts.year, opts.month);
  const play = (s: Speed) => {
    if (opts.finished && s) return;
    const reason = gate.play(s);
    if (reason) ack.current(reason);
    publish();
  };
  const resumeAfter = (s: Speed) => { gate.resumeAfter(s); publish(); };
  const reset = () => { gate.reset(); publish(); };
  useEffect(() => {
    const visibility = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);
  useEffect(() => {
    if (opts.finished) play(0);
  }, [opts.finished]);

  useEffect(() => {
    if (speed === 0 || opts.finished || !visible || opts.busy) return;
    const id = window.setTimeout(() => {
      if (gate.speed === speed && gate.canTick && !document.hidden) onDay.current();
    }, DAY_MS / speed);
    return () => window.clearTimeout(id);
  }, [speed, opts.year, opts.month, opts.day, opts.finished, visible, opts.busy, opts.revision]);

  const toggle = () => play(speed ? 0 : lastSpeed);
  const setAutoPause = (on: boolean) => {
    setAutoPauseState(on);
    try {
      localStorage.setItem(PREFS_KEY, on ? 'autopause' : 'no-autopause');
    } catch {
      // Only a convenience.
    }
  };

  // Space pauses and resumes; the up and down arrows change the speed. Not while typing.
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || opts.finished) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) toggle();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        // Up is faster, down is slower, and slower than slow is stopped.
        e.preventDefault();
        const ladder: Speed[] = [0, ...SPEEDS];
        const at = ladder.indexOf(speed) + (e.key === 'ArrowUp' ? 1 : -1);
        play(ladder[Math.max(0, Math.min(ladder.length - 1, at))]!);
      }
    };
    // Stop the space bar also pressing whichever button has focus.
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !typing(e.target)) e.preventDefault();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  return { speed, lastSpeed, resumeSpeed: gate.resumeSpeed, reason: gate.primary, day: opts.day, days, play, toggle, pause: () => play(0), resumeAfter, sync, reset, autoPause, setAutoPause };
}

export type ClockState = ReturnType<typeof useClock>;

/** Pause and the four speeds. */
export function ClockControls({ clock }: { clock: ClockState }) {
  return (
    <div className="clock" role="group" aria-label="Clock">
      <div className="clock-buttons">
        <button className={clock.speed === 0 ? 'active' : ''} aria-pressed={clock.speed === 0} onClick={() => clock.play(0)} title="Pause (space)" aria-label="Pause">
          ❚❚
        </button>
        {SPEEDS.map((s, i) => (
          <button key={s} className={clock.speed === s ? 'active' : ''} aria-pressed={clock.speed === s} onClick={() => clock.play(s)} disabled={!!clock.reason && !softPause(clock.reason)} title={`${speedName(s)} speed`} aria-label={`${speedName(s)} speed`}>
            {'▶'.repeat(i + 1)}
          </button>
        ))}
      </div>
      {clock.reason && <small className="quiet" role="status" aria-label="Clock pause reason" style={{ display: 'block', textAlign: 'center', fontSize: 11, lineHeight: 1.2 }}>Paused ({PAUSE_LABEL[clock.reason]})</small>}
    </div>
  );
}
