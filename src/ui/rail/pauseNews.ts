import type { RailNews } from '../../sim/rail/railGame';
import { compareDates, newsIdentity, type NewsDate } from '../../sim/rail/chronology';

type Month = Pick<NewsDate, 'year' | 'month'>;

/** A dated notice uses its complete arrival date; only old saves use the day field. */
export function arrivalDay(n: RailNews, month: Month): number {
  if (!n.arrival) return n.day ?? 1;
  const order = compareDates({ ...month, day: 1 }, { ...n.arrival, day: 1 });
  return order > 0 ? 1 : order < 0 ? Infinity : n.arrival.day;
}

export function arrivedNews(news: RailNews[], date: NewsDate): RailNews[] {
  return news.filter(n => arrivalDay(n, date) <= date.day);
}

interface NewsPauses {
  seen: Set<string>;
  pictures: RailNews[];
  agents: RailNews[];
  gazette: RailNews[];
}

/**
 * Consume each arriving notice once, even when a different reason already
 * stopped the clock. The initial/load snapshot seeds the cursor so old news
 * isn't replayed. A picture takes priority over an agent or Gazette pause
 * for the same notice. Preferences are read at arrival.
 */
export function collectNewsPauses(
  news: RailNews[], date: NewsDate, turn: number, seen: ReadonlySet<string> | null,
  preferences: { picture: (n: RailNews) => boolean; agent: (n: RailNews) => boolean; gazette: (n: RailNews) => boolean },
  finished = false,
): NewsPauses {
  const now = finished ? news : arrivedNews(news, date);
  const result: NewsPauses = { seen: new Set(now.map(n => newsIdentity(news, n, turn))), pictures: [], agents: [], gazette: [] };
  if (!seen || finished) return result;
  for (const n of now) {
    if (seen.has(newsIdentity(news, n, turn))) continue;
    if (preferences.picture(n)) result.pictures.push(n);
    else if (preferences.agent(n)) result.agents.push(n);
    else if (preferences.gazette(n)) result.gazette.push(n);
  }
  return result;
}
