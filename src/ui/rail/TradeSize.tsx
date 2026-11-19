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

/** One row of chips for the trade size, shared by every list in Markets: each chip adds to the total, which you may also type. */
export function TradeSizeBar({ unit = 'Shares or lots' }: { unit?: string }) {
  const n = useTradeSize();
  const what = unit.toLowerCase();
  return (
    <div className="trade-size" role="group" aria-label="Trade size">
      <span className="label" data-tip={`Every buy, sell, short and cover button deals in this many ${what}. Each chip adds to the total.`}>{unit}</span>
      {TRADE_SIZES.map((s) => (
        <button key={s} type="button" className="chip" aria-label={`Add ${s.toLocaleString('en-US')}`} data-tip={`Add ${s.toLocaleString('en-US')}`} onClick={() => setTradeSize(n + s)}>+{short(s)}</button>
      ))}
      <span className="trade-total">
        <button type="button" aria-label="One fewer" data-tip="One fewer" disabled={n <= 0} onClick={() => setTradeSize(n - 1)}>−</button>
        <input type="number" min={0} max={MAX_SIZE} step={1} inputMode="numeric" aria-label={`${unit} a trade`} data-tip={`${unit} a trade: type any number`} value={n}
          onChange={(e) => setTradeSize(Number(e.target.value))} onFocus={(e) => e.target.select()} />
        <button type="button" aria-label="One more" data-tip="One more" disabled={n >= MAX_SIZE} onClick={() => setTradeSize(n + 1)}>+</button>
        <button type="button" className="clear" aria-label="Clear" data-tip="Back to nothing, to add up a new amount" disabled={n === 0} onClick={() => setTradeSize(0)}>×</button>
      </span>
    </div>
  );
}
