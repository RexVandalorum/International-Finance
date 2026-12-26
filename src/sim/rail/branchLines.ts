import { PLAYER } from './control';
import { calendarNow, calendarOf, historyOn, monthAt, type Opening } from './datedHistory';
import { isJapan } from './era';
import { hash } from './executives';
import { heldForGauge } from './gaugeBill';
import { influence } from './lobbying';
import { coin } from './money';
import { CONGRESS, effectiveMood } from './politics';
import { priced } from './prices';
import { heldBack } from './wantedLines';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Drawing water to one's own field. The Seiyukai won its elections with branch
// lines. A district that voted for it was surveyed, one that had voted twice
// saw surveyors with money, and a member from Iwate had a line sent round
// three sides of a mountain to pass his voters. A man with a private railroad
// has a use for it too, since a state line that ends at his junction brings
// him what it carries. He gives to the party's chest, and the line that was to
// come in five years comes in three.

/** The party's man is in charge of the railroads from here. */
export const BRANCHES_FROM = monthAt(1908, 7);
/** Months a line is brought forward, and the least there can be left to wait. */
export const SOONER = 24;
const LEAST_WAIT = 8;
/** What the chest expects, at the prices of 1881. */
const PRESENT = 6_000;
const PRESENT_MILE = 160;
/** Months before the party will hear you again. */
export const HEAR_AGAIN = 12;

export const branchKey = (o: Opening): string => `${o[0]}|${o[1]}|${o[2]}`;

/** Months sooner that a line of the state's is to open. */
export const sooner = (state: RailGameState, o: Opening): number => state.japan?.early?.[branchKey(o)] ?? 0;

const mineAt = (state: RailGameState, city: string) => {
  const { network } = worldOf(state);
  return (network.edges.get(city) ?? []).some((e) => state.companies[e.railroad.id]?.controller === PLAYER);
};

/** The state's lines still to come that would meet a road of yours, the next first. */
export function branchesNear(state: RailGameState): Opening[] {
  if (!isJapan(state.scenarioId) || !historyOn(state) || calendarNow(state) < BRANCHES_FROM) return [];
  const gone = new Set(state.japan?.opened ?? []);
  const now = calendarNow(state);
  return calendarOf(state.scenarioId)!.openings
    .filter((o) => state.companies[o[0]]?.crown && !gone.has(branchKey(o)) && monthAt(o[4], o[5]) > now && !heldBack(state, o) && (mineAt(state, o[1]) || mineAt(state, o[2])))
    .sort((a, b) => monthAt(a[4], a[5]) - monthAt(b[4], b[5]));
}

export const branchPresent = (state: RailGameState, o: Opening): number => Math.round(priced(state, PRESENT + PRESENT_MILE * o[3]) / 500) * 500;

export function branchOdds(state: RailGameState): number {
  const odds = 0.6 + effectiveMood(state, CONGRESS) * 0.35 + Math.min(0.2, influence(state, CONGRESS) * 0.15) - state.notoriety / 300;
  return Math.max(0.1, Math.min(0.95, odds));
}

export function branchProblem(state: RailGameState, key: string): string | null {
  const o = branchesNear(state).find((x) => branchKey(x) === key);
  if (!o || state.finished) return 'There is nothing to ask for.';
  if (heldForGauge(state, o)) return 'It waits for the wide gauge.';
  if (sooner(state, o)) return 'It has been brought forward already.';
  if (monthAt(o[4], o[5]) - calendarNow(state) <= LEAST_WAIT + 4) return 'The rails are nearly down.';
  const asked = state.japan?.asked?.party;
  if (asked !== undefined && calendarNow(state) - asked < HEAR_AGAIN) return `The party has heard you this year. Ask again in ${HEAR_AGAIN - (calendarNow(state) - asked)} months.`;
  return state.cash < branchPresent(state, o) ? `Takes ${coin(branchPresent(state, o))}.` : null;
}

/** Give to the party's chest, and mention the line. The caller checks branchProblem. Mutates the state. */
export function askBranch(state: RailGameState, key: string, news: RailNews[]): void {
  const g = state.japan!;
  const o = branchesNear(state).find((x) => branchKey(x) === key)!;
  const now = calendarNow(state);
  const cost = branchPresent(state, o);
  state.cash -= cost;
  state.notoriety = Math.min(100, state.notoriety + 1);
  (g.asked ??= {}).party = now;
  const { network } = worldOf(state);
  const where = `${network.cities.get(o[1])?.name ?? o[1]} to ${network.cities.get(o[2])?.name ?? o[2]}`;
  if (hash(`${state.seed}|branch|${key}|${now}`) >= branchOdds(state)) {
    news.push({ kind: 'politics', text: `The Seiyukai thanks you for ${coin(cost)}, and has a good deal to say about ${where}. None of it is a date.` });
    return;
  }
  (g.early ??= {})[key] = Math.min(SOONER, monthAt(o[4], o[5]) - now - LEAST_WAIT);
  news.push({ kind: 'politics', text: `The Seiyukai has ${coin(cost)} for its chest, and it turns out that the line from ${where} was always meant to be built first. The surveyors have been given a new map.` });
}
