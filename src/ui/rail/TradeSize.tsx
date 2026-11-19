import { useSyncExternalStore } from 'react';

/** The sizes a trade button deals in: shares on the share list, lots on the Exchange. */
export const TRADE_SIZES = [1, 5, 25, 100, 500, 1000, 5000, 10000];
const KEY = 'international-finance:rail:trade-size';

function load(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return TRADE_SIZES.includes(n) ? n : 100;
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

export function setTradeSize(n: number): void {
  size = n;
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

/** One row of chips for the trade size, shared by every list in Markets. */
export function TradeSizeBar({ unit = 'Shares or lots' }: { unit?: string }) {
  const n = useTradeSize();
  return (
    <div className="trade-size" role="group" aria-label="Trade size">
      <span className="label" data-tip={`Every buy, sell, short and cover button deals in this many ${unit.toLowerCase()}`}>{unit}</span>
      {TRADE_SIZES.map((s) => (
        <button key={s} type="button" className={`chip${s === n ? ' active' : ''}`} aria-pressed={s === n} aria-label={`${s.toLocaleString('en-US')} a trade`} onClick={() => setTradeSize(s)}>{short(s)}</button>
      ))}
    </div>
  );
}
