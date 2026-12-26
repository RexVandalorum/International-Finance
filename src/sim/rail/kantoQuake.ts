import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { electricOf } from './electricRoads';
import { isJapan } from './era';
import { coin } from './money';
import type { Network } from './network';
import { CONGRESS } from './politics';
import { ruinOf } from './reconstruction';
import { railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';

// The earthquake. At two minutes to noon on Saturday the first of September
// 1923 the ground moved under Sagami Bay. It threw down Yokohama and Odawara,
// brought a hillside onto a train at Nebukawa, and overturned the noonday
// cooking fires of Tokyo, which burned for two days in a high wind. A hundred
// and five thousand people died, nearly forty thousand of them in one open
// lot where they had gone to be safe. In the week after it, several thousand
// Koreans were murdered on a rumor.
//
// A road with line near it comes out of it with part of that line down
// (reconstruction.ts mends it), and what stood beside it in the burned towns
// shut. The president of a road is asked one thing, which is what his trains
// are for this month. What the fire did to the city it did to its railroads as
// well, for the people who were burned out went to live along them.

export type QuakeAnswer = 'carry' | 'gift' | 'lines';
export const QUAKE_ANSWERS: readonly QuakeAnswer[] = ['carry', 'gift', 'lines'];

export const QUAKE = monthAt(1923, 9);
const OPEN_FOR = 1;

/** The share of line down at each town. A line takes the mean of its two ends. */
const DOWN: Readonly<Record<string, number>> = {
  'jp-odawara': 0.8, 'jp-yokohama': 0.55, 'jp-yokosuka': 0.55, 'jp-tokyo': 0.32, 'jp-tateyama': 0.4, 'jp-tamagawa': 0.22, 'jp-hachioji': 0.12, 'jp-chiba': 0.08, 'jp-numazu': 0.1, 'jp-kofu': 0.08, 'jp-kawagoe': 0.05,
};
/** Where the fire was, how much of each city was gone, and the months until a building along the line opens again. */
const BURNED: Readonly<Record<string, number>> = { 'jp-tokyo': 0.12, 'jp-yokohama': 0.2 };
const SHUT = 9;
/** What it costs to put one up again, against what it cost at first. No policy in Japan covers a fire that an earthquake lit. */
const AGAIN = 0.35;

/** Free trains for a month, as a part of last month's receipts. */
const FREE = 0.4;
const GIFT = 0.05;
const GIFT_LEAST = 10_000;
const GIFT_MOST = 5_000_000;
/** What gangs taken off everything else mend at once. */
export const AT_ONCE = 0.15;

const yours = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0);

/** What part of a road's line the earthquake would leave down. */
export function quakeHarm(network: Network, id: string): number {
  const segments = network.railroads.get(id)?.segments ?? [];
  const miles = segments.reduce((n, s) => n + s.miles, 0);
  if (!miles) return 0;
  return Math.round((segments.reduce((n, s) => n + (s.miles * ((DOWN[s.from] ?? 0) + (DOWN[s.to] ?? 0))) / 2, 0) / miles) * 1000) / 1000;
}

export const quakeOpen = (state: RailGameState): boolean => state.japan?.quake !== undefined && !state.finished;

const freeTrains = (state: RailGameState, id: string) => Math.round((state.companies[id]!.results.at(-1)?.gross ?? 0) * FREE);
export function quakeCost(state: RailGameState, answer: QuakeAnswer): number {
  if (answer === 'lines') return 0;
  if (answer === 'gift') return Math.round(Math.max(GIFT_LEAST, Math.min(GIFT_MOST, state.cash * GIFT)) / 1000) * 1000;
  return yours(state).reduce((n, id) => n + freeTrains(state, id), 0);
}

export function quakeProblem(state: RailGameState, answer: QuakeAnswer): string | null {
  if (!quakeOpen(state)) return 'It is over.';
  if (!QUAKE_ANSWERS.includes(answer)) return 'There is nothing to do.';
  if (answer === 'gift') return state.cash < quakeCost(state, answer) ? 'You do not have the cash.' : null;
  if (!yours(state).length) return 'You run no railroad.';
  if (answer === 'lines') return yours(state).some((id) => ruinOf(state, id) > 0) ? null : 'No line of yours is down.';
  return null;
}

/** Say what the month is for. The caller checks quakeProblem. Mutates the state. */
export function answerQuake(state: RailGameState, answer: QuakeAnswer, news: RailNews[]): void {
  const cost = quakeCost(state, answer);
  delete state.japan!.quake;
  const diet = state.legislatures?.[CONGRESS];
  const liked = (by: number) => { if (diet) diet.mood = Math.min(1, diet.mood + by); };
  const standing = (by: number) => { if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + by); };
  if (answer === 'carry') {
    for (const id of yours(state)) {
      const c = state.companies[id]!;
      c.treasury -= freeTrains(state, id);
      c.morale = Math.min(1, (c.morale ?? 0.5) + 0.12);
    }
    state.notoriety = Math.max(0, state.notoriety - 10);
    liked(0.12);
    standing(3);
    news.push({ kind: 'building', text: `Your trains carry anyone who can get to them, and nobody is asked for a ticket. They ride on the roofs, on the couplings and on the tenders, with bedding and birdcages. It costs your roads ${coin(cost)} in fares. A great many people will remember which line it was.` });
    return;
  }
  if (answer === 'gift') {
    state.cash -= cost;
    state.notoriety = Math.max(0, state.notoriety - 8);
    liked(0.08);
    standing(5);
    news.push({ kind: 'personal', text: `You give ${coin(cost)} for rice, blankets and barracks. Warships of four nations are in the bay with the same. The Emperor has given ten million yen, and the Mitsui and the Iwasaki five million each.` });
    return;
  }
  const names: string[] = [];
  for (const id of yours(state)) {
    const ruin = ruinOf(state, id);
    if (ruin <= 0) continue;
    state.ruin![id] = Math.max(0.002, Math.round((ruin - AT_ONCE) * 1000) / 1000);
    if (!state.rushing?.includes(id)) (state.rushing ??= []).push(id);
    names.push(worldOf(state).network.railroads.get(id)!.short);
  }
  news.push({ kind: 'building', text: `Every man of your ${names.join(' and ')} who can hold a shovel is on the line, clerks and conductors with the rest, and an army engineer battalion beside them. Some of them do not know yet what has become of their families. The gangs stay until it is done.` });
}

/** Knock down what was in the way. Mutates the state. */
function strike(state: RailGameState): string[] {
  const { network } = worldOf(state);
  const mine: string[] = [];
  for (const [id, c] of Object.entries(state.companies)) {
    const harm = quakeHarm(network, id);
    if (harm > 0.004) {
      const ruin = state.ruin ?? {};
      ruin[id] = Math.min(0.95, Math.round((ruinOf(state, id) + harm) * 1000) / 1000);
      state.ruin = ruin;
      c.condition = Math.max(0.2, c.condition - harm * 0.35);
      if (!c.crown) c.price = Math.max(1, Math.round(c.price * (1 - harm * 0.5) * 8) / 8);
      if (c.controller === PLAYER) mine.push(`${Math.round(harm * 100)}% of the ${network.railroads.get(id)!.short}`);
    }
    for (const s of electricOf(state, id)?.sites ?? []) {
      if (!BURNED[s.city] || s.building > 0) continue;
      const cost = Math.round(s.cost * AGAIN);
      s.building = SHUT;
      s.last = 0;
      c.treasury -= cost;
      c.invested += cost;
    }
  }
  const index = state.cityGrowth?.index;
  if (index) for (const [city, part] of Object.entries(BURNED)) if (network.cities.has(city)) index[city] = (index[city] ?? 1) * (1 - part);
  return mine;
}

/** September 1923, and what came of it. Mutates the state. */
export function quakeMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !isJapan(state.scenarioId) || !historyOn(state)) return;
  const now = calendarNow(state);
  if (now === QUAKE && !g.done.includes('quake')) {
    g.done.push('quake');
    g.before = Math.round(railNetWorth(state));
    const down = strike(state);
    if (yours(state).length || state.cash >= GIFT_LEAST) g.quake = now + OPEN_FOR;
    news.push({
      pop: 'quake', kind: 'event',
      text: `At two minutes to noon on the first of the month the ground moved. Yokohama is gone. At Nebukawa a hillside came down on the station as a train was drawing in, and took both of them into the sea with more than a hundred people. In Tokyo the noonday fires were alight under the rice, and the city burned until Monday. In the yard of an army clothing depot, where forty thousand people had gone with what they could carry, the fire came over the wall. A hundred and five thousand are dead.${down.length ? ` You have ${down.join(' and ')} down.` : ''}`,
    });
    news.push({
      kind: 'event',
      text: 'By the first night it was being said that Koreans were setting the fires and poisoning the wells. It was not true. The police passed it on, and the Home Ministry sent it out by wireless. Men of the neighborhoods stood at every crossing and railroad station with swords, clubs and bamboo spears, and told people to say words that Koreans find hard to say. They have killed several thousand Koreans, several hundred Chinese, and Japanese who had the accent of another province or could not hear. Soldiers and policemen have done some of it. The government will own to two hundred and thirty-three.',
    });
    return;
  }
  if (g.quake !== undefined && now >= g.quake) {
    delete g.quake;
    if (!yours(state).length) return;
    state.notoriety = Math.min(100, state.notoriety + 3);
    for (const id of yours(state)) state.companies[id]!.morale = Math.max(0, (state.companies[id]!.morale ?? 0.5) - 0.06);
    news.push({ kind: 'building', text: 'Your stations sold tickets all through September, as usual, to people who had nothing but what they stood in. It has been written about.' });
  }
}

// Out of the city.

/** The years it takes for the city to move to the end of the line, and what it adds to an electric road's local business by then. */
const MOVED = 60;
export const SUBURBS = 0.3;
/** What the people who were burned out are worth to an electric road from Tokyo, less one. */
export function suburbs(state: RailGameState, greatest: string): number {
  if (greatest !== 'jp-tokyo' || !historyOn(state)) return 0;
  return SUBURBS * Math.max(0, Math.min(1, (calendarNow(state) - QUAKE) / MOVED));
}
