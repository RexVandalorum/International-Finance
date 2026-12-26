import { ABROAD, abroadHeld, abroadIds, abroadWorth } from './abroad';
import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isJapan } from './era';
import { coin } from './money';
import { routeMiles } from './network';
import { controlBook, controlOf, frozenWorth } from './warControls';
import { railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';

// The end. At noon on the fifteenth of August 1945 the Emperor spoke on the
// wireless, in a voice that nobody had heard and in a language that few could
// follow. The trains ran. What a Japanese owned outside Japan was gone that
// week. What he owned in it was counted by the Americans in 1946, and the
// largest of it was taken, by a levy on capital that went up to ninety yen in
// the hundred. The fortunes are ranked here by what was found when the holding
// companies of the great houses were opened, in the money of that year.

export const SURRENDER = monthAt(1945, 8);

/** The share capital that the great houses had in their holding companies when these were closed, in yen, and the largest single fortune among the Mitsui. From the records of the Holding Company Liquidation Commission, by way of the business historians. */
export const GREAT_HOUSES: readonly (readonly [name: string, yen: number])[] = [
  ['the Mitsui', 630_000_000],
  ['the Iwasaki of Mitsubishi', 340_000_000],
  ['the Sumitomo', 260_000_000],
  ['the Yasuda', 145_000_000],
  ['Mitsui Takanaga, the richest man of his house', 47_000_000],
];
const PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

/** Where your fortune stands among the great houses. */
export function greatHouse(state: RailGameState): { place: number; above?: string; below?: string } {
  const worth = railNetWorth(state);
  const place = GREAT_HOUSES.filter(([, y]) => y > worth).length;
  return { place, above: GREAT_HOUSES[place - 1]?.[0], below: GREAT_HOUSES[place]?.[0] };
}
export function greatHouseLine(state: RailGameState): string {
  const { place, above, below } = greatHouse(state);
  if (place >= GREAT_HOUSES.length) return 'Not among them';
  return `${PLACES[place]}${above ? `, after ${above}` : ''}${below ? `${above ? ' and' : ','} before ${below}` : ''}`;
}

/** The levy of 1946 on what a man had at midnight on the third of March, slice by slice. */
const LEVY: readonly (readonly [over: number, rate: number])[] = [
  [100_000, 0.25], [110_000, 0.3], [120_000, 0.35], [130_000, 0.4], [150_000, 0.45], [170_000, 0.5], [200_000, 0.55], [300_000, 0.6], [500_000, 0.65], [1_000_000, 0.7], [1_500_000, 0.75], [3_000_000, 0.8], [5_000_000, 0.85], [15_000_000, 0.9],
];
export function capitalLevy(worth: number): number {
  let tax = 0;
  LEVY.forEach(([over, rate], i) => {
    const to = LEVY[i + 1]?.[0] ?? Infinity;
    if (worth > over) tax += (Math.min(worth, to) - over) * rate;
  });
  return Math.round(tax);
}

const atEnd = (state: RailGameState): boolean => isJapan(state.scenarioId) && historyOn(state) && calendarNow(state) >= SURRENDER && !!state.japan?.done.includes('surrender');
const mineAll = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0);

/** The lines the war writes into the summing up. */
export function warExploits(state: RailGameState): { label: string; value: string }[] {
  if (!atEnd(state)) return [];
  const b = controlOf(state);
  const worth = railNetWorth(state);
  const levy = capitalLevy(worth);
  const out = [{ label: 'Among the great houses', value: greatHouseLine(state) }];
  if (levy > 0) out.push({ label: 'After the levy of 1946', value: `${coin(worth - levy)}, in yen that buy less every week` });
  if (frozenWorth(state) > 0) out.push({ label: 'Owed to you in frozen bonds', value: `${coin(frozenWorth(state))}, and still owed` });
  if (b?.abroad) out.push({ label: 'Lost across the sea', value: coin(b.abroad) });
  if (b?.taken?.length) out.push({ label: 'Taken for the war', value: b.taken.map((t) => `${t.name}, ${t.miles} miles${t.promise ? ', with a promise in writing. It is not kept' : ''}`).join('. ') });
  return out;
}

/** Two more things there are to win, once the war has begun. */
export function warGoals(state: RailGameState): { label: string; value: string; tip: string }[] {
  if (!isJapan(state.scenarioId) || !historyOn(state) || calendarNow(state) < monthAt(1938, 8)) return [];
  const mine = mineAll(state);
  const { network } = worldOf(state);
  const best = mine.sort((a, b) => routeMiles(network.railroads.get(b)!) - routeMiles(network.railroads.get(a)!))[0];
  const ready = controlOf(state)?.ready;
  return [
    { label: 'Your own to the end', value: best ? `${atEnd(state) ? 'Yes' : 'So far'}, the ${network.railroads.get(best)!.short}` : 'No, you run no railroad', tip: 'Still run a railroad of your own in August 1945, when the ministry has joined and taken what it wanted.' },
    { label: 'The people on the line', value: ready === 'people' ? 'Yes, there were shelters, and the families were out' : ready ? 'No, something else came first' : calendarNow(state) > monthAt(1944, 9) ? 'No, you had no line to look after' : 'Not yet asked', tip: 'When you are asked in the summer of 1944 what to do before the raids, look after your people.' },
  ];
}

/** What there was to read in the last month, for the summing up, which leaves no room for a picture. */
export const lastDays = (state: RailGameState): string[] => (state.finished && atEnd(state) ? state.news.filter((n) => n.pop === 'raid' || n.pop === 'surrender').map((n) => n.text) : []);

/** August 1945. Mutates the state. */
export function endsMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !historyOn(state) || calendarNow(state) !== SURRENDER || g.done.includes('surrender')) return;
  g.done.push('surrender');
  const lost = Math.round(abroadWorth(state));
  const names = abroadIds(state).filter((id) => abroadHeld(state, id) > 0).map((id) => ABROAD[id].name);
  if (lost > 0) {
    controlBook(state).abroad = lost;
    g.abroad!.held = {};
  }
  state.market *= 0.7;
  const mine = mineAll(state);
  news.push({
    pop: 'surrender', kind: 'event',
    text: `Russia came into Manchuria on the ninth, with a million and a half men. At noon on the fifteenth everyone was told to stand by a wireless set. The Emperor said, in court Japanese and through a good deal of crackling, that the war had not turned out to Japan's advantage and that the unbearable must be borne. Some people wept and some looked at one another to see what it meant. At a small station in Yamagata the stationmaster listened with his cap off, put it on, and sent out the twelve o'clock. ${mine.length ? 'Your trains ran that afternoon as well. ' : ''}They were the only thing in the country that was where the timetable said. In Seoul the next day people were in the streets with a flag that had been hidden for thirty-five years.${lost > 0 ? ` What you had in the ${names.join(' and the ')} is gone, ${coin(lost)} of it. It was never paid for by the people it was taken from, and it will not be paid for now.` : ''}`,
  });
}
