import { useEffect, useRef, useState } from 'react';
import type { RailNews } from '../../sim/rail/railGame';

// Real time on top of the monthly simulation. The clock walks the days of the
// month and settles the month when it runs out, never sooner; every action
// works whether the clock is running or paused.

export type Speed = 0 | 0.5 | 1 | 2 | 4;
/** Slowest first, each twice the one before. */
export const SPEEDS: Speed[] = [0.5, 1, 2, 4];
const speedName = (s: Speed) => (s === 0.5 ? '½×' : `${s}×`);

/** Milliseconds a day takes at 1×: a month in about fifteen seconds. */
const DAY_MS = 750;
const PREFS_KEY = 'international-finance:rail:clock';

export function daysIn(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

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
 * Days ticking forward at the chosen speed; calls onMonthEnd when the month
 * runs out. Always starts paused.
 */
export function useClock(opts: { year: number; month: number; finished: boolean; onMonthEnd: () => void }) {
  const [speed, setSpeed] = useState<Speed>(0);
  const [day, setDay] = useState(1);
  const [lastSpeed, setLastSpeed] = useState<Speed>(1);
  const [autoPause, setAutoPauseState] = useState(loadAutoPause);
  const monthEnd = useRef(opts.onMonthEnd);
  monthEnd.current = opts.onMonthEnd;
  const days = daysIn(opts.year, opts.month);

  // The month is being settled: the clock waits on its last day until the new month comes.
  const ending = useRef(false);
  // A new month starts on the first.
  useEffect(() => {
    ending.current = false;
    setDay(1);
  }, [opts.year, opts.month]);
  useEffect(() => {
    if (opts.finished) setSpeed(0);
  }, [opts.finished]);

  useEffect(() => {
    if (speed === 0) return;
    const id = window.setInterval(() => setDay((d) => d + 1), DAY_MS / speed);
    return () => window.clearInterval(id);
  }, [speed]);

  useEffect(() => {
    if (day > days && !ending.current) {
      ending.current = true;
      monthEnd.current();
    }
  }, [day, days]);

  const play = (s: Speed) => {
    setSpeed(s);
    if (s) setLastSpeed(s);
  };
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

  /**
   * The month is settled: the clock starts the new one on its first day. Call it with the new month's state.
   * The wait at the month's end is lifted when the new month renders, not here: a day tick from the old month
   * whose effects have yet to run would otherwise see its last day passed and settle the new month at once.
   * A game put away mid-settle passes `drop` to lift it now.
   */
  const newMonth = (drop = false) => {
    if (drop) ending.current = false;
    setDay(1);
  };
  return { speed, lastSpeed, day: Math.min(day, days), days, play, toggle, pause: () => setSpeed(0), autoPause, setAutoPause, newMonth };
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
          <button key={s} className={clock.speed === s ? 'active' : ''} aria-pressed={clock.speed === s} onClick={() => clock.play(s)} title={`${speedName(s)} speed`} aria-label={`${speedName(s)} speed`}>
            {'▶'.repeat(i + 1)}
          </button>
        ))}
      </div>
    </div>
  );
}
