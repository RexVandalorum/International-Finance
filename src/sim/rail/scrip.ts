import { PLAYER } from './control';
import { earningsPerShare, fairPrice, rescaleHolding, worldOf, type RailGameState, type RailNews } from './railGame';
import { cur } from './money';

// Boards did not let a hundred-dollar share earn forty dollars. A dividend
// much over ten per cent was taken for proof of extortion, and brought the
// legislature down on the road's rates; so a prosperous board gave its
// holders more shares instead, and paid a modest rate on the larger number.
// The holders were no poorer, the capital on the books grew, and the papers
// called it water. This keeps the shares of the best roads near par, where
// they traded, and makes a fat cash dividend a political act.

/** Earnings a share at which a board capitalises them. */
export const SCRIP_EPS = 14;
/** What it aims to leave each share earning afterwards. */
export const SCRIP_TARGET = 9;
/** The largest stock dividend at one time: three shares for one. */
export const SCRIP_MAX = 3;
/** A cash dividend over this many dollars a share a year draws the public's eye. */
export const DIVIDEND_CAP = 10;
/** Notoriety each half year you pay over the cap. */
export const DIVIDEND_HEAT = 1;

/** More shares for every holder, in proportion: the price and the dividend rate fall to match. Mutates the state. */
export function stockDividend(state: RailGameState, id: string, ratio: number): void {
  const c = state.companies[id];
  if (!c || !(ratio > 1)) return;
  c.shares = Math.round(c.shares * ratio);
  c.price = Math.max(2, Math.round((c.price / ratio) * 8) / 8);
  c.priceHistory = c.priceHistory.map((p) => p / ratio);
  c.dividend /= ratio;
  for (const who of Object.keys(c.stakes)) c.stakes[who] = Math.round(c.stakes[who]! * ratio);
  if (state.holdings[id]) state.holdings[id] = Math.round(state.holdings[id]! * ratio);
  if (c.treasuryStock) c.treasuryStock = Math.round(c.treasuryStock * ratio);
  const sh = state.shell;
  if (sh?.stock?.[id]) sh.stock[id] = Math.round(sh.stock[id]! * ratio);
  // You paid the same for the larger number of shares: the cost a share falls with the price, and shorts and orders follow.
  rescaleHolding(state, id, ratio);
}

/** A split ratio in words, in the smallest whole numbers: 1.6 is "eight for five", 2 is "two for one", 0.2 is "one for five". */
export function splitWords(ratio: number): string {
  const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const say = (n: number) => words[n - 1] ?? String(n);
  for (let d = 1; d <= 10; d++) {
    const n = Math.round(ratio * d);
    if (n >= 1 && Math.abs(n / d - ratio) < 1e-9) return `${say(n)} for ${say(d)}`;
  }
  return `${ratio.toFixed(2)} for one`;
}

/** The stock dividend a board would declare on these earnings: 1 for none. */
export function scripRatio(eps: number): number {
  if (eps < SCRIP_EPS) return 1;
  return Math.min(SCRIP_MAX, Math.max(1.2, Math.round((eps / SCRIP_TARGET) * 10) / 10));
}

/** Before the game opens: the richest roads have long since capitalised their earnings. Mutates the state. */
export function capitaliseAtStart(state: RailGameState): void {
  for (const [id, c] of Object.entries(state.companies)) {
    // More than once for the very richest, which three for one does not bring down.
    for (let n = 0; n < 3; n++) {
      const ratio = scripRatio(earningsPerShare(c));
      if (ratio === 1) break;
      stockDividend(state, id, ratio);
    }
    c.price = Math.round(fairPrice(c, 1) * 8) / 8;
    c.priceHistory = [c.price];
  }
}

/** After the half-year's accounts: boards you do not run capitalise fat earnings, and yours are watched. Mutates the state. */
export function scripHalf(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id);
    if (!rr || c.receivership > 0) continue;
    if (c.controller === PLAYER) {
      if (c.dividend > DIVIDEND_CAP) {
        state.notoriety = Math.min(100, state.notoriety + DIVIDEND_HEAT);
        if (state.month === 12) news.push({ kind: 'politics', railroad: id, text: `Your ${rr.short} pays ${cur()}${c.dividend.toFixed(2)} a share, more than ten per cent on its stock. The farmers' papers print the figure beside its freight rates and ask the legislature what it means to do. A stock split or a smaller payout would quiet them.` });
      }
      continue;
    }
    const ratio = scripRatio(earningsPerShare(c));
    if (ratio === 1) continue;
    const yours = state.holdings[id] ?? 0;
    stockDividend(state, id, ratio);
    const pct = Math.round((ratio - 1) * 100);
    const mine = state.holdings[id] ?? 0;
    news.push({ kind: 'finance', railroad: id, text: `The ${rr.name} splits its stock ${splitWords(ratio)}, a ${pct}% stock dividend capitalising its earnings: ${c.shares.toLocaleString('en-US')} shares now stand where there were fewer, quoted at ${cur()}${c.price.toFixed(2)}.${yours > 0 ? ` Your ${yours.toLocaleString('en-US')} shares become ${mine.toLocaleString('en-US')}, worth what they were before the split; your cost a share falls to match.` : ''}` });
  }
}
