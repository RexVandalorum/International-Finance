import { fitted } from './brakes';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { PLAYER } from './control';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { priced } from './prices';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The races to the North. In the summer of 1888 the companies of the East
// Coast and the West Coast raced their ten o'clock trains from London to
// Edinburgh, and in 1895 their night trains to Aberdeen, each run a few
// minutes faster than the other had been the night before. They said all the
// while that they were not racing. Run one of the companies and you say
// whether it does. Run none and you may have money on it.

export type Coast = 'east' | 'west';
export type RaceMove = 'race' | 'keep' | 'terms';
export interface RaceBooks {
  /** The race on now, and the month it is settled. */
  year?: number;
  until?: number;
  moves?: Record<string, RaceMove>;
  bet?: { side: Coast; sum: number };
  /** Who the public thinks is faster, until a month. */
  fame?: { side: Coast; until: number };
  /** The West Coast has raced to Aberdeen, and will go on running that way until something happens. */
  fast?: boolean;
}

interface Race {
  at: number;
  until: number;
  to: string;
  /** Each side's best, in minutes from London, if it wins and if it loses. */
  best: Record<Coast, readonly [won: number, lost: number]>;
  east: number;
  open: string;
}

/** The companies of each coast, from London north. */
export const COASTS: Record<Coast, readonly string[]> = {
  east: ['great-northern', 'york-newcastle-berwick', 'north-british'],
  west: ['london-north-western', 'caledonian'],
};
export const COAST_NAME: Record<Coast, string> = { east: 'East Coast', west: 'West Coast' };
const other = (c: Coast): Coast => (c === 'east' ? 'west' : 'east');

const RACES: Record<number, Race> = {
  1888: {
    at: monthAt(1888, 7), until: monthAt(1888, 9), to: 'Edinburgh', best: { east: [447, 465], west: [441, 458] }, east: 0.58,
    open: 'The West Coast has put its ten o\'clock from Euston into Edinburgh in eight hours and a half, to match the East Coast\'s from King\'s Cross. The East Coast has answered with eight. Crowds are waiting at Preston to see the engines changed. Nobody will say that it is a race.',
  },
  1895: {
    at: monthAt(1895, 7), until: monthAt(1895, 9), to: 'Aberdeen', best: { east: [505, 520], west: [512, 538] }, east: 0.42,
    open: 'Racing again, and this time by night, to Aberdeen. The trains leave Euston and King\'s Cross at eight and come together at Kinnaber Junction, thirty-eight miles short of the end, where whichever is offered to the signalman first goes first.',
  },
};
/** What a week of it costs each company in engines, coal and empty road. */
export const RACE_COST = 30_000;
export const FAME_MONTHS = 14;
const FAME = 0.04;
const SHADE = 0.02;
/** How much a company's own part counts for. */
const SPUR = 0.14;
export const BETS = [250, 1_000, 5_000] as const;
/** What the bookmaker keeps. */
const VIG = 0.08;
/** The odds that a racing train leaves the road, on a line without the block and the brake. */
const SPILL = 0.12;

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
export const coastSide = (road: string): Coast | undefined => (COASTS.east.includes(road) ? 'east' : COASTS.west.includes(road) ? 'west' : undefined);
export const raceOn = (state: Pick<RailGameState, 'interest'>): (Race & { year: number }) | undefined => {
  const y = state.interest?.race?.year;
  return y && RACES[y] ? { ...RACES[y]!, year: y } : undefined;
};
const mineOn = (state: RailGameState, side: Coast) => COASTS[side].filter((id) => state.companies[id]?.controller === PLAYER);
/** A time as the newspapers gave it. */
export const clock = (minutes: number) => `${WORDS[Math.floor(minutes / 60)] ?? Math.floor(minutes / 60)} hours and ${minutes % 60} minutes`;
const WORDS: Record<number, string> = { 7: 'seven', 8: 'eight', 9: 'nine' };

/** The chance that the East Coast has the best of it. */
export function eastOdds(state: RailGameState): number {
  const r = raceOn(state);
  if (!r) return 0.5;
  let p = r.east;
  for (const side of ['east', 'west'] as const) for (const id of mineOn(state, side)) {
    const m = state.interest!.race!.moves?.[id];
    if (m) p += (side === 'east' ? 1 : -1) * (m === 'race' ? SPUR : -SPUR);
  }
  return Math.max(0.1, Math.min(0.9, p));
}
export const raceCost = (state: RailGameState) => priced(state, RACE_COST);

export function raceProblem(state: RailGameState, road: string, move: RaceMove): string | null {
  const c = state.companies[road];
  if (!raceOn(state) || state.finished || !c || c.controller !== PLAYER || !coastSide(road)) return 'There is no race for it to run.';
  if (state.interest!.race!.moves?.[road]) return 'It has its orders.';
  return move === 'race' && c.treasury < raceCost(state) ? 'The company does not have the cash.' : null;
}

/** Say what a company of yours does about it. The caller checks raceProblem. Mutates the state. */
export function setRace(state: RailGameState, road: string, move: RaceMove, news: RailNews[]): void {
  const g = interestOf(state).race!;
  const r = raceOn(state)!;
  const side = coastSide(road)!;
  g.moves = { ...g.moves, [road]: move };
  const name = shortOf(state, road);
  if (move === 'race') {
    state.companies[road]!.treasury -= raceCost(state);
    news.push({ kind: 'building', railroad: road, text: `Your ${name} takes two carriages off the ${r.to} train, gives the drivers their heads, and clears the line in front of it. The guard has been told that if passengers are not in by the time it starts they may follow it.` });
  } else if (move === 'keep') news.push({ kind: 'building', railroad: road, text: `Your ${name} runs to the timetable, and stands in the station until the minute comes. It is quite right, and the ${COAST_NAME[side]} is losing.` });
  else {
    const agreed = hash(`${r.year}|${state.seed}|race-terms`) < TERMS;
    if (agreed) {
      if (g.bet) { state.cash += g.bet.sum; delete g.bet; }
      over(state);
      news.push({ kind: 'building', railroad: road, text: `Your ${name} asks the other side to dinner at the Midland Grand, and they agree on a time that both can keep without killing anybody. The newspapers are disgusted.` });
    } else news.push({ kind: 'building', railroad: road, text: `Your ${name} proposes that the companies agree on a time. The ${COAST_NAME[other(side)]} says that it does not know what you mean, as it is not racing, and takes another four minutes off.` });
  }
}
export const TERMS = 0.5;

/** Whether you may have money on it: not if you run one of the trains. */
export function betProblem(state: RailGameState, sum: number): string | null {
  const g = state.interest?.race;
  if (!raceOn(state) || state.finished) return 'There is no race.';
  if (mineOn(state, 'east').length || mineOn(state, 'west').length) return 'No bookmaker will take it from you.';
  if (g!.bet) return 'You have your money on it.';
  if (!(BETS as readonly number[]).includes(sum)) return 'Name a sum.';
  return state.cash < sum ? 'You do not have the cash.' : null;
}
/** What a winning bet pays on top of the stake. */
export function betPays(state: RailGameState, side: Coast, sum: number): number {
  const p = side === 'east' ? eastOdds(state) : 1 - eastOdds(state);
  return Math.round(sum * ((1 - VIG) / p - (1 - VIG)));
}
export function placeBet(state: RailGameState, side: Coast, sum: number): void {
  state.cash -= sum;
  interestOf(state).race!.bet = { side, sum };
}

function over(state: RailGameState): void {
  const g = interestOf(state).race!;
  delete g.year;
  delete g.until;
  delete g.moves;
  delete g.bet;
}

/** What fame does to a company's passengers. */
export function raceLift(state: RailGameState, road: string): number {
  const f = state.interest?.race?.fame;
  const side = coastSide(road);
  return !f || !side || f.until <= calendarNow(state) ? 1 : f.side === side ? 1 + FAME : 1 - SHADE;
}

function settle(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state).race!;
  const r = raceOn(state)!;
  const p = eastOdds(state);
  const winner: Coast = hash(`${r.year}|${state.seed}|race to the North`) < p ? 'east' : 'west';
  const [won, lost] = [r.best[winner][0], r.best[other(winner)][1]];
  // Trains that are let run have now and then come off.
  for (const id of [...COASTS.east, ...COASTS.west]) {
    if (state.companies[id]?.controller !== PLAYER || g.moves?.[id] !== 'race' || hash(`${r.year}|${id}|${state.seed}|spill`) >= SPILL * (1 - 0.75 * fitted(state, id))) continue;
    const cost = priced(state, 90_000);
    state.companies[id]!.treasury -= cost;
    state.notoriety = Math.min(100, state.notoriety + 5);
    news.push({ pop: 'wreck', kind: 'event', railroad: id, text: `Your ${shortOf(state, id)}'s racing train takes a curve at seventy that was laid out for forty, and leaves the road. The coroner asks why it was going so fast, and is told that it was not racing. Damages come to ${coin(cost)}.` });
  }
  let said = '';
  if (g.bet) {
    const pays = g.bet.side === winner ? g.bet.sum + betPays(state, g.bet.side, g.bet.sum) : 0;
    state.cash += pays;
    said = pays ? ` You had ${coin(g.bet.sum)} on it, and are paid ${coin(pays)}.` : ` You had ${coin(g.bet.sum)} on the ${COAST_NAME[g.bet.side]}.`;
  }
  const mine = [...mineOn(state, 'east'), ...mineOn(state, 'west')];
  g.fame = { side: winner, until: calendarNow(state) + FAME_MONTHS };
  if (r.year === 1895) g.fast = true;
  news.push({
    ...(mine.length || said ? { pop: 'race' as const } : {}), kind: 'building', ...(mine[0] ? { railroad: mine[0] } : {}),
    text: `The race is over. The ${COAST_NAME[winner]} is in ${r.to} from London in ${clock(won)}, and the ${COAST_NAME[other(winner)]}'s best is ${clock(lost)}. ${r.year === 1888 ? 'The companies have met at a hotel and agreed that nobody will do it again.' : 'The passengers were holding on to the seats, and were put down in Aberdeen before anybody was awake to meet them.'}${said}`,
  });
  over(state);
}

/** A month of the races, in the two summers there were any. Mutates the state. */
export function raceMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId) || !historyOn(state)) return;
  const all = interestOf(state);
  const now = calendarNow(state);
  if (all.race?.fame && all.race.fame.until <= now) delete all.race.fame;
  if (all.race?.fast && now >= monthAt(1896, 7)) {
    delete all.race.fast;
    news.push({ kind: 'scandal', text: 'The night train from Euston takes the curve at the north end of Preston station at forty-five miles an hour, where the limit is ten, and goes across the yard into the wall of the bridge. One young man is killed. After that the companies agree on eight hours to Edinburgh at the least, and keep to it for thirty-five years.' });
  }
  for (const [y, r] of Object.entries(RACES)) {
    const k = `race-${y}`;
    if (now < r.at || all.done.includes(k)) continue;
    all.done.push(k);
    // It takes two, with trains all the way, and in the month it happened.
    if (now > r.at || [...COASTS.east, ...COASTS.west].some((id) => !worldOf(state).network.railroads.get(id)?.segments.length || !state.companies[id])) continue;
    all.race = { ...all.race, year: Number(y), until: r.until };
    const mine = [...mineOn(state, 'east'), ...mineOn(state, 'west')];
    if (mine.length) for (const id of mine) news.push({ pop: 'race', kind: 'building', railroad: id, text: `${r.open} Your ${shortOf(state, id)} is one of the ${COAST_NAME[coastSide(id)!]} companies, and its superintendent of the line would like to know what he is to do.` });
    else news.push({ pop: 'race', kind: 'building', text: `${r.open} Everybody at the club has money on it.` });
  }
  if (all.race?.until !== undefined && all.race.until <= now) settle(state, news);
}
