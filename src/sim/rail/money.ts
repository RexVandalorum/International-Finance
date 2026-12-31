// The money a scenario counts in. The books are kept in the scenario's unit of
// account, and this writes them in the coin people talked in. For America and
// Britain the two are the same. Germany's books are kept in thalers and
// written in marks, three to the thaler, so one rule serves every screen.

let sign = '$';
let rate = 1;
let after = false;

/** A coin the books are written in: so many of it to the books' unit, and whether its sign follows the sum, as francs and rubles are written. */
export interface Coin {
  sign: string;
  rate: number;
  after?: boolean;
}

/** Marks to the thaler, from the coinage law of 1873. */
const COINS: Record<string, Coin> = { 'ℳ': { sign: 'ℳ', rate: 3 } };

/**
 * The maps of the wider world keep their books in dollars, as the trunk line
 * map does, and write them in the money the railroads there were paid in. One
 * rate serves the whole game, at about what the money fetched in the map's
 * first years: silver's fall after 1873 is not followed.
 */
export const WORLD_COINS = {
  // Sterling at par, $4.866 to the pound: the roads of the continent were floated in London and paid in gold.
  sterling: { sign: '£', rate: 1 / 4.866 },
  // The franc of the Latin Union, 5.18 to the dollar.
  franc: { sign: 'francs', rate: 5.18, after: true },
  // The paper ruble of the seventies, about two thirds of a gold ruble of 77 cents.
  ruble: { sign: 'rubles', rate: 1.5, after: true },
  // The rupee at about one and eightpence, in 1880.
  rupee: { sign: 'Rs ', rate: 2.5 },
  // The Shanghai tael of silver, at about 66 cents in 1905.
  tael: { sign: 'Tls ', rate: 1.5 },
} satisfies Record<string, Coin>;

export function setCurrency(s: string | undefined | Coin): void {
  const c = typeof s === 'object' ? s : COINS[s ?? '$'] ?? { sign: s ?? '$', rate: 1 };
  sign = c.sign;
  rate = c.rate;
  after = !!c.after;
}

/** The sign money is written with in the game in hand: $, £, ℳ and so on. */
export function cur(): string {
  return sign.trim();
}

/** How many of the game's coins make one of the books' units: 1 in America and Britain, 3 in Germany. */
export function coinRate(): number {
  return rate;
}

/** A sum in the game's books, written in its coin: whole, or to so many places, with a word such as m or k after the figure. */
export function coin(sum: number, places = 0, tail = ''): string {
  const x = sum * rate;
  const n = `${places > 0 ? x.toFixed(places) : (Math.round(x) || 0).toLocaleString('en-US')}${tail}`;
  return after ? `${n} ${sign}` : `${sign}${n}`;
}

/** Sums written into a fixed text in dollars, put into the game's coin. */
export function localSums(text: string): string {
  if (sign === '$' && rate === 1) return text;
  return text.replace(/\$([\d,]+(?:\.\d+)?)( million)?/g, (_, n: string, m?: string) => {
    const x = Number(n.replace(/,/g, ''));
    if (!m) return coin(x);
    const v = x * rate;
    const tenths = Math.round(v * 10) / 10;
    return coin(tenths / rate, Number.isInteger(tenths) ? 0 : 1, ' million');
  });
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
