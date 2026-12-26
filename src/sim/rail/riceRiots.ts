import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { hash } from './executives';
import { coin } from './money';
import { CONGRESS } from './politics';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The rice riots. Rice had doubled in the war, and in the first week of August
// 1918, when the cabinet said that it would send an army to Siberia, the
// dealers bought all there was. The wives of the fishermen of Uozu stood on
// the beach and would not let a boat be loaded with it. By the middle of the
// month there were crowds in three hundred towns, the trading house of Suzuki
// was burned at Kobe, and soldiers fired. Emperor and millionaires gave
// money, the papers were told not to print any of it, and the cabinet fell.
//
// A railroad has men who eat rice, stations with rice in them, and a
// president with a large house. What it does about it is asked once.

export type RiceAnswer = 'rice' | 'gift' | 'guard';
export const RICE_ANSWERS: readonly RiceAnswer[] = ['rice', 'gift', 'guard'];

export const RIOTS = monthAt(1918, 8);
/** Months the question stays open. */
const OPEN_FOR = 1;
/** Rice at last year's price for the men, against a month's running cost: half a year of it. */
const RICE_BILL = 0.3;
/** What the rich were asked for: a part of what is in the house, between so much and so much. */
const GIFT = 0.04;
const GIFT_LEAST = 5_000;
const GIFT_MOST = 1_000_000;
/** The odds that the men of a road that does nothing walk out. */
export const RICE_STRIKE = 0.5;
/** And of one with soldiers on the platforms. */
export const GUARDED_STRIKE = 0.3;

const yours = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0);

/** Whether the question is before you. */
export const riceOpen = (state: RailGameState): boolean => state.japan?.rice !== undefined && !state.finished;

export function riceCost(state: RailGameState, answer: RiceAnswer): number {
  if (answer === 'guard') return 0;
  if (answer === 'gift') return Math.round(Math.max(GIFT_LEAST, Math.min(GIFT_MOST, state.cash * GIFT)) / 1000) * 1000;
  return yours(state).reduce((n, id) => n + riceBill(state, id), 0);
}
const riceBill = (state: RailGameState, id: string) => Math.round((state.companies[id]!.results.at(-1)?.runningCost ?? 0) * RICE_BILL);

export function riceProblem(state: RailGameState, answer: RiceAnswer): string | null {
  if (!riceOpen(state)) return 'The streets are quiet.';
  if (!RICE_ANSWERS.includes(answer)) return 'There is nothing to do.';
  if (answer === 'gift') return state.cash < riceCost(state, answer) ? 'You do not have the cash.' : null;
  if (!yours(state).length) return 'You run no railroad.';
  if (answer === 'rice') return yours(state).some((id) => state.companies[id]!.treasury < riceBill(state, id)) ? 'The treasury cannot stand it.' : null;
  return null;
}

/** Answer the streets. The caller checks riceProblem. Mutates the state. */
export function answerRice(state: RailGameState, answer: RiceAnswer, news: RailNews[]): void {
  const cost = riceCost(state, answer);
  delete state.japan!.rice;
  if (answer === 'gift') {
    state.cash -= cost;
    if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + 4);
    state.notoriety = Math.max(0, state.notoriety - 8);
    const diet = state.legislatures?.[CONGRESS];
    if (diet) diet.mood = Math.min(1, diet.mood + 0.1);
    news.push({ kind: 'personal', text: `You give ${coin(cost)} to sell rice cheap in the towns. The Mitsui and the Iwasaki have given a million yen each, and the Emperor three million. Your name is on the list, and nobody has come to look at your house.` });
    walkOuts(state, RICE_STRIKE, news);
    return;
  }
  if (answer === 'rice') {
    for (const id of yours(state)) {
      const c = state.companies[id]!;
      c.treasury -= riceBill(state, id);
      c.morale = Math.min(1, (c.morale ?? 0.5) + 0.2);
    }
    news.push({ kind: 'building', text: `Your roads buy rice by the wagon and sell it to their own men at last year's price, for ${coin(cost)}. It is unloaded at the shops in the middle of the day, where everyone can see it. The men stay at work.` });
    return;
  }
  state.notoriety = Math.min(100, state.notoriety + 5);
  for (const id of yours(state)) {
    const c = state.companies[id]!;
    c.morale = Math.max(0, (c.morale ?? 0.5) - 0.12);
  }
  news.push({ kind: 'politics', text: 'The governor lends you infantry for the stations, and nobody touches a sack of rice. The sergeants come from the same villages as the porters. Neither of them will look at you.' });
  walkOuts(state, GUARDED_STRIKE, news);
}

function walkOuts(state: RailGameState, odds: number, news: RailNews[]): void {
  for (const id of yours(state)) {
    const c = state.companies[id]!;
    const wage = 1 - 1.5 * (c.wageLevel ?? (c.wages === 'cut' ? -0.2 : 0));
    if ((c.strike ?? 0) > 0 || hash(`${state.seed}|rice|${id}`) >= odds * wage) continue;
    c.strike = 1 + Math.floor(hash(`${state.seed}|rice-len|${id}`) * 2);
    news.push({ pop: 'strike', kind: 'event', railroad: id, text: `The men of your ${worldOf(state).network.railroads.get(id)!.short} have done the sum. A month's pay will buy half the rice it bought two years ago, and they are not coming in until it buys more.` });
  }
}

/** August 1918, and what came of it. Mutates the state. */
export function riceMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan!;
  if (!historyOn(state)) return;
  const now = calendarNow(state);
  if (now === RIOTS && !g.done.includes('rice')) {
    g.done.push('rice');
    const mine = yours(state).length > 0;
    if (mine) g.rice = now + OPEN_FOR;
    news.push({ ...(mine ? { pop: 'rice' as const } : {}), kind: 'event', text: 'The fishermen\'s wives of Toyama Bay would not let the rice boats sail, and in three weeks the whole country is in the street. Rice costs twice what it did at New Year. At Kobe a crowd has burned the offices of Suzuki, the rice importers, to the ground. There are soldiers in a hundred towns, and the papers have been told to print nothing about it.' });
    return;
  }
  if (g.rice !== undefined && now >= g.rice) {
    delete g.rice;
    news.push({ kind: 'politics', text: 'The rice is cheaper and the crowds have gone home, or to prison. Your men noticed that you had nothing to say.' });
    for (const id of yours(state)) {
      const c = state.companies[id]!;
      c.morale = Math.max(0, (c.morale ?? 0.5) - 0.08);
    }
    walkOuts(state, RICE_STRIKE, news);
  }
}
