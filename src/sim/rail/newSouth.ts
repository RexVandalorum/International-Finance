import { isSouth } from './era';
import { findAt, startRush, type Find } from './resources';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The New South. Atlanta's editors preached it and Northern money believed
// them: iron at Birmingham, phosphate dug from the Carolina rivers, tobacco
// rolled at Durham, cotton spun beside the fields it grew in, and in the end
// hotels for millionaires on the Florida sands. Each trade has its place and
// its year. From then the town is marked on the map for it, and works of that
// kind may be founded there, by you or by anyone.

interface NewTrade {
  city: string;
  industry: Find['industry'];
  at: readonly [number, number];
  /** Men hurry to it, as to any strike. The census already counts the rest. */
  rush?: true;
  text: string;
}

/** Where and when each trade came, by the scenario's own calendar. */
export const NEW_TRADES: readonly NewTrade[] = [
  { city: 'charleston', industry: 'phosphate', at: [1867, 10], text: 'Dr. St. Julien Ravenel shows that the stones in the beds of the Ashley River are phosphate. Worked with acid they make the fertilizer the worn cotton fields need, and Charleston has something to sell again.' },
  { city: 'knoxville', industry: 'coal', at: [1870, 3], text: 'Welsh miners open the seams at Coal Creek, in the hills behind Knoxville. East Tennessee has coal for every engine and forge in the South, if a railroad will carry it.' },
  { city: 'birmingham', industry: 'iron', at: [1871, 6], rush: true, text: 'The Elyton Land Company lays out a city in a cornfield where two railroads will cross in Jones Valley, Alabama, and calls it Birmingham. Red Mountain is iron ore from end to end, and the coal is six miles away.' },
  { city: 'durham', industry: 'tobacco', at: [1874, 4], text: 'Washington Duke moves his tobacco from the farm to a factory by the depot at Durham. The Bull Durham works is there already, and the whole country has learned to smoke the bright leaf.' },
  { city: 'hot-springs', industry: 'resort', at: [1875, 1], text: 'The Arlington Hotel opens at Hot Springs in Arkansas. Rich invalids will come from Chicago and St. Louis for the baths, if they can come in a railroad car.' },
  { city: 'winston', industry: 'tobacco', at: [1875, 3], text: 'Richard Joshua Reynolds, a planter\'s son from Virginia, sets up a little red factory at Winston to press plug tobacco.' },
  { city: 'greenville-sc', industry: 'mills', at: [1876, 1], text: 'The Camperdown Mill is spinning at the falls of the Reedy River in Greenville. The mill men have seen that cotton can be spun where it grows, by water that costs nothing.' },
  { city: 'waycross', industry: 'lumber', at: [1879, 4], text: 'Sawmill men and turpentine makers move into the longleaf pine round Waycross. The forest runs to the horizon in every direction, and it is sold for a dollar and a quarter an acre.' },
  { city: 'charlotte', industry: 'mills', at: [1881, 1], text: 'The Charlotte Cotton Mills start their spindles. The town means to be the middle of a hundred miles of mills.' },
  { city: 'brookhaven', industry: 'lumber', at: [1882, 3], text: 'Michigan lumbermen have cut the last of their own pine and are buying Mississippi\'s. The saws are going up round Brookhaven.' },
  { city: 'spartanburg', industry: 'mills', at: [1882, 9], text: 'Clifton Mill is running near Spartanburg, and Pelham and Pacolet are building. Farm families are coming down out of the hills for the wages.' },
  { city: 'st-augustine', industry: 'resort', at: [1885, 5], text: 'Work begins on a great hotel at St. Augustine for Henry Flagler of Standard Oil. The rich have found out Florida, and will pay any price to be warm in January.' },
  { city: 'asheville', industry: 'resort', at: [1886, 7], text: 'The Battery Park Hotel opens on its hill at Asheville. Summer visitors come for the mountain air, and a young Vanderbilt is asking what the land costs.' },
  { city: 'tampa', industry: 'resort', at: [1888, 7], text: 'The cornerstone is laid at Tampa for Henry Plant\'s hotel, with silver minarets and a mile of porches. He means to outdo Flagler.' },
  { city: 'ocala', industry: 'phosphate', at: [1890, 1], rush: true, text: 'Hard-rock phosphate is found west of Ocala, richer than Carolina\'s. Men who came to Florida to grow oranges are sinking pits in their groves, and land sells by the hour.' },
];

const no = (at: readonly [number, number]) => at[0] * 12 + at[1] - 1;
const clock = (s: Pick<RailGameState, 'year' | 'month' | 'sandbox'>) => (s.year - (s.sandbox?.shift ?? 0)) * 12 + s.month - 1;

/** A trade history is yet to bring to this town: prospectors do not find another there first. */
export function tradeToCome(state: Pick<RailGameState, 'scenarioId'>, city: string): boolean {
  return isSouth(state.scenarioId) && NEW_TRADES.some((t) => t.city === city);
}

/** The month's new trades. Mutates the state. */
export function newSouthMonth(state: RailGameState, news: RailNews[]): void {
  if (!isSouth(state.scenarioId)) return;
  const now = clock(state);
  const { network } = worldOf(state);
  for (const t of NEW_TRADES) {
    // A game that opens after a trade began has it from the first month.
    if (no(t.at) > now || findAt(state, t.city) || !network.cities.has(t.city)) continue;
    (state.finds ??= []).push({ city: t.city, industry: t.industry, year: state.year, month: state.month });
    if (no(t.at) !== now) continue;
    if (t.rush) startRush(state, t.city);
    news.push({ kind: 'event', tab: 'industry', text: t.text });
  }
}
