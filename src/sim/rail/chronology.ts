import type { RailGameState, RailNews } from './railGame';
import { daysIn } from './calendar';

/** Gregorian dates record when a fact is committed and when it is reported.
 * For private forecasts this is the date the intelligence report itself was
 * received, not a claim that the predicted event has already happened. */
export interface NewsDate { year: number; month: number; day: number }
export const dateAt = (g: Pick<RailGameState, 'year' | 'month' | 'clock'>): NewsDate =>
  ({ year: g.year, month: g.month, day: g.clock.day });
export const lastDate = (g: Pick<RailGameState, 'year' | 'month'>): NewsDate =>
  ({ year: g.year, month: g.month, day: daysIn(g.year, g.month) });
const dateKey = (d: NewsDate) => `${d.year}-${d.month}-${d.day}`;
export const compareDates = (a: NewsDate, b: NewsDate) =>
  a.year - b.year || a.month - b.month || a.day - b.day;

/** Never rewrite the identity or dates of a previously committed notice. */
export function datedNews(items: RailNews[], occurrence: NewsDate, arrival: NewsDate, batch: string): RailNews[] {
  return items.map((n, i) => n.id ? n : {
    ...n, id: `${dateKey(occurrence)}:${batch}:${i}`, occurred: occurrence, arrival, day: arrival.day,
  });
}

/** Stable for new reports; positional fallback is only for imported legacy news. */
export function newsIdentity(news: RailNews[], n: RailNews, turn: number): string {
  return n.id ?? `legacy:${turn}:${news.indexOf(n)}`;
}

/** Whether events fall on their own days: always, once the day scheduler has the game. */
export const datedPlay = (g: RailGameState) => g.clock.events === 'dated';
