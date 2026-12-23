import { useSyncExternalStore } from 'react';

/** The sizes a trade button deals in: shares on the share list, lots on the Exchange. */
export const TRADE_SIZES = [1, 5, 25, 100, 500, 1000, 5000, 10000];
const KEY = 'international-finance:rail:trade-size';

function load(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 && n <= MAX_SIZE ? n : 100;
  } catch {
    return 100;
  }
}

let size = load();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The most one click may deal in. */
export const MAX_SIZE = 1_000_000;

export function setTradeSize(n: number): void {
  size = Math.max(0, Math.min(MAX_SIZE, Math.floor(n) || 0));
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}

/** The size every buy, sell, short and cover button in Markets uses, kept in this browser. */
export function useTradeSize(): number {
  return useSyncExternalStore(subscribe, () => size);
}

const short = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n));

const STEP_KEY = 'international-finance:rail:trade-step';
let step = (() => {
  try {
    const n = Number(localStorage.getItem(STEP_KEY));
    return TRADE_SIZES.includes(n) ? n : 1;
  } catch {
    return 1;
  }
})();

/** Choose the chip the − and + by the total move by. */
export function setTradeStep(n: number): void {
  if (!TRADE_SIZES.includes(n)) return;
  step = n;
  try {
    localStorage.setItem(STEP_KEY, String(n));
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}

export function useTradeStep(): number {
  return useSyncExternalStore(subscribe, () => step);
}

/** The chip next to this one, to the left (−1) or right (+1), stopping at the ends. */
export function nextStep(from: number, dir: -1 | 1): number {
  const k = TRADE_SIZES.indexOf(from);
  return TRADE_SIZES[Math.max(0, Math.min(TRADE_SIZES.length - 1, (k < 0 ? 0 : k) + dir))]!;
}

/**
 * One row of chips for the trade size, shared by every list in Markets. A chip adds itself to the
 * total and becomes the step; − and + by the total take away or add the step; the arrows, or the
 * left and right keys, move the step to the next chip. The total may also be typed.
 */
export function TradeSizeBar({ unit = 'Shares or lots' }: { unit?: string }) {
  const n = useTradeSize();
  const st = useTradeStep();
  const what = unit.toLowerCase();
  const by = st.toLocaleString('en-US');
  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setTradeSize(n + (e.key === 'ArrowUp' ? st : -st));
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setTradeStep(nextStep(st, e.key === 'ArrowLeft' ? -1 : 1));
    }
  };
  return (
    <div className="trade-size" role="group" aria-label="Trade size" onKeyDown={onKey}>
      <span className="label" data-tip={`Every buy, sell, short and cover button deals in this many ${what}. A chip adds itself and becomes the step for − and +, and the arrows, or the left and right keys, move the step.`}>{unit}</span>
      {TRADE_SIZES.map((s) => (
        <button key={s} type="button" className={`chip${s === st ? ' active' : ''}`} aria-pressed={s === st} aria-label={`${short(s)}, add ${s.toLocaleString('en-US')}`} data-tip={`Add ${s.toLocaleString('en-US')}, and step by ${s.toLocaleString('en-US')}`}
          onClick={() => { setTradeStep(s); setTradeSize(n + s); }}>{short(s)}</button>
      ))}
      <span className="trade-total">
        <button type="button" className="step-arrow" aria-label="Smaller step" data-tip="Move the step to the smaller chip" disabled={st === TRADE_SIZES[0]} onClick={() => setTradeStep(nextStep(st, -1))}>‹</button>
        <button type="button" aria-label={`Take away ${by}`} data-tip={`Take away ${by}`} disabled={n <= 0} onClick={() => setTradeSize(n - st)}>−</button>
        <input type="number" min={0} max={MAX_SIZE} step={st} inputMode="numeric" aria-label={`${unit} a trade`} data-tip={`${unit} a trade. Type any number, or up and down to step by ${by}`} value={n}
          onChange={(e) => setTradeSize(Number(e.target.value))} onFocus={(e) => e.target.select()} />
        <button type="button" aria-label={`Add ${by} more`} data-tip={`Add ${by}`} disabled={n >= MAX_SIZE} onClick={() => setTradeSize(n + st)}>+</button>
        <button type="button" className="step-arrow" aria-label="Larger step" data-tip="Move the step to the larger chip" disabled={st === TRADE_SIZES[TRADE_SIZES.length - 1]} onClick={() => setTradeStep(nextStep(st, 1))}>›</button>
        <button type="button" className="clear" aria-label="Clear" data-tip="Back to nothing, to add up a new amount" disabled={n === 0} onClick={() => setTradeSize(0)}>×</button>
      </span>
    </div>
  );
}
