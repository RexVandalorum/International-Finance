// The money a scenario counts in. The books are kept in the scenario's unit of
// account, and this writes them in the coin people talked in. For America and
// Britain the two are the same. Germany's books are kept in thalers and
// written in marks, three to the thaler, so one rule serves every screen.

let sign = '$';
let rate = 1;

/** Marks to the thaler, from the coinage law of 1873. */
const COINS: Record<string, number> = { 'ℳ': 3 };

export function setCurrency(s: string | undefined): void {
  sign = s ?? '$';
  rate = COINS[sign] ?? 1;
}

/** The sign money is written with in the game in hand: $, £ or ℳ. */
export function cur(): string {
  return sign;
}

/** A sum in the game's books, written in its coin: whole, or to so many places. */
export function coin(sum: number, places = 0): string {
  const x = sum * rate;
  return `${sign}${places > 0 ? x.toFixed(places) : (Math.round(x) || 0).toLocaleString('en-US')}`;
}

/** A sum in the game's books as a bare number of coins, for a box the player types in. */
export function inCoin(sum: number): number {
  return Math.round(sum * rate * 1000) / 1000;
}

/** What the player typed in coin, as a sum in the game's books. */
export function fromCoin(coins: number): number {
  return coins / rate;
}

/** A price as the tape prints it, in eighths. */
export function eighths(sum: number): string {
  const price = inCoin(sum);
  const whole = Math.floor(price + 1e-9);
  const e = Math.round((price - whole) * 8);
  if (e === 8) return String(whole + 1);
  const frac = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][e]!;
  return whole === 0 && frac ? frac : `${whole}${frac}`;
}
