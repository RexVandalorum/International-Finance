import type { RailGameState, RailNews } from '../../sim/rail/railGame';
import type { WorkAsk } from '../../sim/rail/worksOfficer';
import type { FreightAsk } from '../../sim/rail/freightTerms';
import type { BridgeAsk } from '../../sim/rail/bridges';
import type { MergerOffer } from '../../sim/rail/baronMergers';
import type { Claim } from '../../sim/rail/claims';
import type { ReceiverWarning } from '../../sim/rail/receiverWatch';
import { arrivalDay } from './pauseNews';

// New settlement notices arrive as soon as the next month opens. Legacy saves
// retain their recorded delivery days and fallback schedule.

type Game = Pick<RailGameState, 'year' | 'month' | 'seed' | 'news' | 'finished'> & Partial<Pick<RailGameState, 'clock'>>;

const ym = (year: number, month: number) => year * 12 + month;

/** Made at the settlement that opened this month, rather than earlier or at your desk. */
const fresh = (game: Game, made: number | undefined) => made !== undefined && made === ym(game.year, game.month) - 1;

/** The day of this month word of something comes in: the first matching news, or a fixed day of its own. */
export function dayOfWord(game: Game, key: string, match: (n: RailNews) => boolean): number {
  const days = game.news.filter(match).map((n) => arrivalDay(n, game));
  if (days.length) return Math.min(...days);
  if (game.clock?.events === 'dated') return 1;
  const length = new Date(game.year, game.month, 0).getDate();
  let h = (game.seed ^ (ym(game.year, game.month) * 2654435761)) >>> 0;
  for (let k = 0; k < key.length; k++) h = Math.imul(h ^ key.charCodeAt(k), 16777619) >>> 0;
  return 2 + (h % (length - 1));
}

const has = (n: RailNews, railroad: string, text: RegExp | string) =>
  n.railroad === railroad && (typeof text === 'string' ? n.text.includes(text) : text.test(n.text));

export function workAskDay(game: Game, a: WorkAsk): number {
  if (!fresh(game, a.made)) return 1;
  return dayOfWord(game, `works:${a.railroad}:${a.city}:${a.kind}`, (n) => n.kind === 'advice' && n.tab === 'construction' && n.railroad === a.railroad);
}

/** The day a works owner comes to you: his asks are kept by the month counted from nought. */
export function freightAskDay(game: Game, a: FreightAsk): number {
  if (!fresh(game, a.made + 1)) return 1;
  return dayOfWord(game, `freight:${a.id}`, (n) => n.kind === 'personal' && (a.even ? /is getting up an agreement/.test(n.text) : has(n, a.railroad, /part of its freight charges back, in private/)));
}

export function bridgeAskDay(game: Game, a: BridgeAsk): number {
  if (!fresh(game, a.made)) return 1;
  return dayOfWord(game, `bridge:${a.railroad}:${a.from}:${a.to}:${a.river}`, (n) => has(n, a.railroad, a.river));
}

export function offerDay(game: Game, o: MergerOffer): number {
  if (!fresh(game, ym(o.year, o.month))) return 1;
  return dayOfWord(game, `offer:${o.id}`, (n) => n.kind === 'control' && has(n, o.target, /offers to buy/));
}

export function claimDay(game: Game, c: Claim): number {
  if (!fresh(game, ym(c.since.year, c.since.month))) return 1;
  return dayOfWord(game, `claim:${c.id}`, (n) => n.text.includes(c.name));
}

/** The treasurer's warning is always made at the settlement just past. */
export function warningDay(game: Game, w: ReceiverWarning): number {
  return dayOfWord(game, `receiver:${w.railroad}`, (n) => n.kind === 'finance' && has(n, w.railroad, /warns/));
}

/** The banker's letter on your men's wages is made at the settlement just past. */
export function wagesDay(game: Game): number {
  return dayOfWord(game, 'wages', (n) => n.kind === 'personal' && /will not meet the wages/.test(n.text));
}

/** The annual meeting sits from the day the call to it comes in. */
export function meetingDay(game: Game, railroad: string): number {
  return dayOfWord(game, `meeting:${railroad}`, (n) => has(n, railroad, /sits this month/));
}

/** Whether it has reached your desk by this day. Everything is in once the game is over. */
export const hasArrived = (game: Game, due: number, day: number) => game.finished || due <= day;
