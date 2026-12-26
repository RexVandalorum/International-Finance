import { controlledBy, PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { coin } from './money';
import { routeMiles } from './network';
import { railNetWorth, trailing, worldOf, type RailGameState } from './railGame';
import { menOf, yourLines } from './railwaymen';
import { londonShare } from './tubes';
import { manchesterToParis, tunnelOf, tunnelOpen } from './tunnel';

// How the Railway Interest ends. On August 4, 1914 the Government takes the
// railways, and pays each company what it earned the year before. What a man
// made of sixty-six years is set against the things the great chairmen wanted,
// and against the largest wills that were proved in their time.

export const STATE_CONTROL = monthAt(1914, 8);

/** The largest wills proved in England before the war, in pounds, as the newspapers gave them. Land was not counted. */
export const WILLS: readonly (readonly [name: string, pounds: number])[] = [
  ['Sir Julius Wernher, of the Rand', 11_000_000],
  ['Charles Morrison, of the City', 10_900_000],
  ['Alfred Beit, of the Rand', 8_000_000],
  ['Thomas Brassey, the contractor', 3_200_000],
  ['Baron Lionel de Rothschild', 2_700_000],
];

/** Where your fortune would stand among them. */
export function willLine(state: RailGameState): string {
  const worth = railNetWorth(state);
  const place = WILLS.filter(([, x]) => x > worth).length;
  if (!place) return `The largest there has ever been, before ${WILLS[0]![0]}`;
  if (place < WILLS.length) return `After ${WILLS[place - 1]![0]}, and before ${WILLS[place]![0]}`;
  return worth >= 1_000_000 ? `A millionaire's, a long way after ${WILLS.at(-1)![0]}` : worth >= 100_000 ? 'A comfortable one, of no interest to the newspapers' : 'It would not be noticed';
}

/** What the State will pay the companies you run each year, for as long as it has them. */
export const stateRent = (state: RailGameState): number => controlledBy(state, PLAYER).reduce((n, id) => n + Math.max(0, trailing(state.companies[id]!.results).net), 0);

/** What the great chairmen wanted, and how near you are, for the Barons page and the summing up. */
export function interestGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isInterest(state.scenarioId) || !historyOn(state)) return [];
  const { network } = worldOf(state);
  const now = calendarNow(state);
  const all = [...network.railroads.values()].filter((r) => state.companies[r.id]).reduce((n, r) => n + routeMiles(r), 0);
  const mine = controlledBy(state, PLAYER);
  const miles = mine.reduce((n, id) => n + routeMiles(network.railroads.get(id)!), 0);
  const riders = now >= monthAt(1863, 1) ? mine.reduce((n, id) => n + londonShare(state, id), 0) : 0;
  const men = menOf(state);
  const lines = yourLines(state);
  const seen = lines.length > 0 && lines.every((id) => state.companies[id]!.unions === 'recognize');
  const out = [
    { label: 'Of the railways of the kingdom', value: mine.length ? `${Math.round((miles / Math.max(1, all)) * 100)}%, ${miles.toLocaleString('en-US')} miles` : 'None', tip: 'The part of all the railway miles on the map that you control.' },
    { label: 'Manchester to Paris', value: manchesterToParis(state) ? 'Yes, under one hand' : tunnelOpen(state) ? 'There is a tunnel, and the line to it is not all yours' : tunnelOf(state).act !== undefined ? 'The tunnel has its Act' : 'Not yet', tip: 'Sir Edward Watkin\'s dream. Run the Sheffield company with a line of its own to London, and the South Eastern with a tunnel under the Channel. Parliament hears a tunnel bill in 1888 and in 1907.' },
  ];
  if (now >= monthAt(1863, 1)) out.push({ label: 'Of the Underground', value: riders > 0.005 ? `${Math.round(riders * 100)}% of the riders` : 'None', tip: 'The part of all the journeys under London that is made on lines of yours.' });
  if (now >= monthAt(1900, 8)) out.push({ label: 'The railwaymen', value: !lines.length ? 'You employ none' : seen ? 'Their union is recognized' : men.strike === 'hold' ? 'You held out against them' : men.grades === 'boards' || men.strike ? 'They have their boards' : men.grades === 'refuse' ? 'You will not see them' : 'You have never met a union man', tip: 'What you have said to the unions, on every company you run.' });
  if (now >= STATE_CONTROL && mine.length) out.push({ label: 'From the State', value: `${coin(stateRent(state))} a year, for as long as the war lasts`, tip: 'The Government runs every railway from August 4, 1914, and pays each company what it earned the year before.' });
  return out;
}
