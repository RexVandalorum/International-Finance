import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt, type Opening } from './datedHistory';
import { isJapan } from './era';
import { applyBillMove, billMoveProblem, type BillTrack, type FederalMove } from './federal';
import { CONGRESS, effectiveMood } from './politics';
import type { Rng } from '../rng';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The wide gauge. Somebody chose three feet six for Japan one afternoon in
// 1870, and the engineers have been sorry since. Baron Goto, who came from
// the four foot eight and a half of Manchuria, would relay the trunk lines,
// and went to the Diet for the money in the winter of 1911. The Seiyukai would
// sooner spend it on new narrow lines, one for every district that votes for
// it. He tried again in 1918, with a plan to begin that April and be done with
// the main island in five years. Hara Takashi came in that September, and by
// the next February the minister could tell the Diet that it was over.
//
// It is put to the vote twice here, and goes as it went unless you move it.
// The Seiyukai has staked itself on its branch lines, so a move counts for half.
// If it is carried the state lays a third rail on its trunk lines, and then
// takes up the old one. Its trains run through to the wide electric roads, and
// a narrow company is left alone with its wagons. The new local lines wait.

export type Round = 'first' | 'second';

export interface GaugePlan {
  /** The bill, while it is before the Diet, and the month of the vote. */
  bill?: BillTrack;
  round?: Round;
  vote?: number;
  /** How each round went. */
  went: Partial<Record<Round, 'lost' | 'won'>>;
  /** The month it was carried. */
  won?: number;
  /** How far the state's gangs are: three rails down, or the change made. */
  stage?: 'three' | 'wide';
}

interface RoundTerms { opens: readonly [number, number]; vote: readonly [number, number]; start: number; blurb: string; text: string; lost: string; beaten: string }
export const ROUNDS: Record<Round, RoundTerms> = {
  first: {
    opens: [1911, 1], vote: [1911, 3], start: -0.42,
    blurb: 'Baron Goto of the Railway Agency would relay the line from Tokyo to Shimonoseki at four feet eight and a half, in thirteen years, for two hundred and thirty million yen. The army and the ironmasters like it. The Seiyukai has promised its voters that money already, in smaller pieces.',
    text: 'Baron Goto brings the Diet a bill for the wide gauge. Trunk trains would be half as heavy again, and there would be no new branch lines for as long as it took. The Seiyukai, which has half the house, has gone away to count branch lines.',
    lost: 'The Diet has put the wide gauge off to a committee, which means that it has put it off. The Seiyukai gets its branch lines. Baron Goto says that his successors will pay for this by the ton.',
    beaten: 'The wide gauge is beaten, and by more than anyone had looked for. Members who had been thought to be for it had been spoken to.',
  },
  second: {
    opens: [1918, 1], vote: [1918, 3], start: -0.22,
    blurb: 'Baron Goto is back, and has had both gauges running side by side at Haramachi to show that it can be done. The plan is to start this April and to have the main island finished in five years. The Seiyukai wants eight thousand miles of new local lines.',
    text: 'The cabinet asks the Diet for the wide gauge again. A stretch of the Yokohama line has been laid with four rails for the members to go and look at, and they have been given lunch there. The Seiyukai has eaten the lunch.',
    lost: 'The Diet adjourns without a vote on the wide gauge. Mr. Hara of the Seiyukai is asked what he has against it. He says that he has nothing against it, but that people who have no railroad at all come first, and that there are a great many of them.',
    beaten: 'The wide gauge is voted down, and nobody will hear of it again in a hurry. Mr. Hara sends you a box of dried persimmons.',
  },
};

/** What is left of a move on a bill that the largest party has staked itself against. */
const STAKED = 0.5;
export const GAUGE_TITLE = 'The Wide Gauge Bill';
export const GAUGE_LOBBY = [{ who: 'The army, Baron Goto and the ironmasters', push: 1 }, { who: 'The Seiyukai and the towns with no railroad', push: -1 }];
/** Months from the vote until three rails are down, and until the old one is taken up. */
export const THREE_RAILS = 20;
export const ALL_WIDE = 60;
/** Months a new local line of the state's waits while that is going on. */
export const LOCALS_WAIT = 48;
/** The state's railroad that the bill is about: Hokkaido's stays as it is. */
export const TRUNK = 'jp-state';

export const gaugePlan = (state: Pick<RailGameState, 'japan'>): GaugePlan | undefined => state.japan?.gauge;
export const wideWon = (state: Pick<RailGameState, 'japan'>): boolean => gaugePlan(state)?.won !== undefined;

/** Whether one of the state's openings waits for the gangs on the trunk lines. */
export function heldForGauge(state: RailGameState, o: Opening): boolean {
  const won = gaugePlan(state)?.won;
  if (won === undefined || !state.companies[o[0]]?.crown || calendarNow(state) < won) return false;
  return calendarNow(state) < Math.max(won, monthAt(o[4], o[5])) + LOCALS_WAIT;
}

export function gaugeMoveProblem(state: RailGameState, move: FederalMove): string | null {
  if (move === 'amend') return 'It is a gauge. It cannot be amended.';
  return billMoveProblem(state, CONGRESS, gaugePlan(state)?.bill, move);
}
/** Push the bill one way or the other. The caller checks gaugeMoveProblem. Mutates the state. */
export function moveGauge(state: RailGameState, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  applyBillMove(state, CONGRESS, gaugePlan(state)!.bill!, GAUGE_TITLE, move, side, rng, news);
}

/** The wide gauge, by the month. Mutates the state. */
export function gaugeMonth(state: RailGameState, news: RailNews[]): void {
  if (!isJapan(state.scenarioId) || !historyOn(state) || !state.companies[TRUNK]?.crown) return;
  const now = calendarNow(state);
  if (now < monthAt(...ROUNDS.first.opens)) return;
  const p = (state.japan!.gauge ??= { went: {} });
  for (const [round, r] of Object.entries(ROUNDS) as [Round, RoundTerms][]) {
    if (p.went[round] || p.won !== undefined || p.round || now < monthAt(...r.opens)) continue;
    if (now >= monthAt(...r.vote)) {
      p.went[round] = 'lost';
      continue;
    }
    p.round = round;
    p.vote = monthAt(...r.vote);
    p.bill = { monthsLeft: p.vote - now, support: Math.max(-0.7, Math.min(0.1, r.start - effectiveMood(state, CONGRESS) * 0.05)), staked: STAKED } as BillTrack;
    const mine = Object.values(state.companies).some((c) => c.controller === PLAYER);
    news.push({ ...(mine ? { pop: 'wideGauge' as const } : {}), kind: 'politics', text: r.text });
  }
  if (p.bill && p.vote !== undefined && p.round) {
    p.bill.monthsLeft = Math.max(0, p.vote - now);
    if (now >= p.vote) {
      const r = ROUNDS[p.round];
      const carried = p.bill.support >= 0;
      p.went[p.round] = carried ? 'won' : 'lost';
      if (carried) p.won = now;
      news.push({ ...(carried ? { pop: 'wideWon' as const } : {}), kind: 'politics', text: carried
        ? 'The Diet has voted for the wide gauge. The minister had come with a speech for when he lost, and had to be told to sit down. Three rails will be down from Tokyo to Shimonoseki in two years and the old one will be up in five. The branch lines will have to wait, and forty members of the Seiyukai have gone home to explain it.'
        : p.bill.support < r.start - 0.2 ? r.beaten : r.lost });
      delete p.bill;
      delete p.vote;
      delete p.round;
    }
  }
  if (p.won === undefined) return;
  if (!p.stage && now >= p.won + THREE_RAILS) {
    p.stage = 'three';
    state.gauges = { ...state.gauges, [TRUNK]: 'mixed' };
    news.push({ kind: 'building', railroad: TRUNK, text: 'The state has three rails down on its main lines, and runs trains of both gauges over them. The electric roads can send a car through to it without anybody getting out.' });
  } else if (p.stage === 'three' && now >= p.won + ALL_WIDE) {
    p.stage = 'wide';
    state.gauges = { ...state.gauges, [TRUNK]: 'broad' };
    const { network } = worldOf(state);
    const left = [...network.railroads.values()].filter((r) => r.gauge === 'standard' && r.segments.length && state.companies[r.id] && !state.companies[r.id]!.crown).length;
    news.push({ kind: 'building', railroad: TRUNK, text: `The old rail is up, and the state's railroad runs on the wide gauge. An engine from Pittsburgh would fit it.${left ? ` There are ${left} private roads still on three foot six, and every load they bring has to be shoveled from one wagon into another.` : ''}` });
  }
}
