import { abroadMonth, abroadWorth } from './abroad';
import { canalMonth } from './canalBill';
import { PLAYER } from './control';
import { isGermany, isInterest, isJapan } from './era';
import { germanNow, germanyOf, historyOn } from './germany';
import { housesMonth } from './greatBanks';
import { lightMonth, lightWorth } from './lightRailways';
import { endYearOf, getRailScenario, railNetWorth, type RailGameState, type RailNews } from './railGame';
import { syndicateMonth } from './syndicate';
import { saleVerdict, SETTLED } from './theSale';

// The private age. Where the chamber has beaten Maybach often enough, the
// years from 1890 belong to the railroads and to the men who own them. Money
// that would have gone into consols looks for other work, and finds it in coal
// and steel (syndicate.ts), in light railways (lightRailways.ts), in Anatolia
// (abroad.ts), and in the boardrooms of the great banks (greatBanks.ts). It
// ends in the first week of August 1914, when the railroads are given back to
// the army for a war that Moltke's nephew has a timetable for.

const no = (year: number, month: number) => year * 12 + month - 1;

/** The first month of it, on the scenario's calendar. */
export const PRIVATE_AGE = no(1890, 1);
/** The last month of the game. */
export const MOBILIZED = no(1914, 8);

/** Whether the years after the fight have come. They come whichever way it went, to a player who plays on. */
export const inPrivateAge = (state: RailGameState): boolean => isGermany(state.scenarioId) && germanNow(state) >= PRIVATE_AGE;

/** Whether this is the month the game is summed up in. Germany has two: 1889 where the state has bought the railroads, and the war where it has not. */
export function lastMonth(state: RailGameState): boolean {
  const end = endYearOf(state);
  const german = isGermany(state.scenarioId) && historyOn(state);
  // Playing on past 1889 ends with the war all the same.
  if (german && germanNow(state) === MOBILIZED && end !== null && end >= state.year) return true;
  if (state.continued || end === null) return false;
  if (german && !state.sandbox && germanNow(state) === SETTLED && !saleVerdict(state)?.lasts) return true;
  const scenario = getRailScenario(state.scenarioId);
  const dated = german || ((isInterest(state.scenarioId) || isJapan(state.scenarioId)) && historyOn(state));
  return state.year === end && state.month === (dated && end - (state.sandbox?.shift ?? 0) === scenario.endYear ? scenario.endMonth ?? 12 : 12);
}

/**
 * The greatest private fortunes in Germany on the eve of the war, in marks,
 * from Rudolf Martin's yearbook of 1913. He had been a privy councilor, and
 * worked them out from the tax lists.
 */
export const FORTUNES_1914: readonly (readonly [name: string, marks: number])[] = [
  ['Bertha Krupp', 283_000_000],
  ['Prince Henckel von Donnersmarck', 254_000_000],
  ['Baron von Goldschmidt-Rothschild', 163_000_000],
  ['the Duke of Ujest', 154_000_000],
  ['the Emperor', 140_000_000],
];
/** The books are in thalers. */
const MARKS = 3;
const PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

/** Where your fortune would stand in the Yearbook of Millionaires. */
export function yearbook(state: RailGameState): { place: number; above?: string; below?: string } {
  const marks = railNetWorth(state) * MARKS;
  const place = FORTUNES_1914.filter(([, m]) => m > marks).length;
  return { place, above: FORTUNES_1914[place - 1]?.[0], below: FORTUNES_1914[place]?.[0] };
}

/** The same in a line, for the summing up. */
export function yearbookLine(state: RailGameState): string {
  const { place, above, below } = yearbook(state);
  if (place >= FORTUNES_1914.length) return railNetWorth(state) * MARKS >= 1_000_000 ? `Listed, a long way after ${above}` : 'Not listed';
  return `${PLACES[place]}${above ? `, after ${above}` : ''}${below ? `${above ? ' and' : ','} before ${below}` : ''}`;
}

/** The age, by the month: its opening, and the week the railroads are taken for the war. Mutates the state. */
export function privateAgeMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  if (isJapan(state.scenarioId)) {
    // Japan has its own light railways and its own shares abroad (japan.ts has the rest).
    lightMonth(state, news);
    abroadMonth(state, news);
    return;
  }
  if (!inPrivateAge(state)) return;
  syndicateMonth(state, news);
  housesMonth(state, news);
  lightMonth(state, news);
  abroadMonth(state, news);
  canalMonth(state, news);
  if (!historyOn(state)) return;
  const g = germanyOf(state);
  if (germanNow(state) !== MOBILIZED || g.done.includes('mobilized')) return;
  g.done.push('mobilized');
  state.market *= 0.8;
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER);
  news.push({
    kind: 'event',
    text: `War. The Emperor signs the order on the afternoon of the first, and by the evening of the second the railroads belong to the army. Eleven thousand trains are to carry three million men, and one of them crosses the Rhine bridge at Cologne every ten minutes. ${mine.length ? 'Your own men run your lines to the minute, by a timetable that was printed years ago. ' : ''}The Exchanges have been shut since the end of July, and nobody can say what anything is worth.`,
  });
}

/** What your part of the new age is worth, coal and steel aside: light railways and shares abroad. */
export const ventureWorth = (state: RailGameState): number => (state.germany?.light || state.germany?.abroad || state.japan?.light || state.japan?.abroad ? lightWorth(state) + abroadWorth(state) : 0);
