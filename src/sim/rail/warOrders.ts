import { PLAYER } from './control';
import { takeForCrown } from './crown';
import { calendarNow, monthAt } from './datedHistory';
import { hash } from './executives';
import { populationNow } from './growth';
import { influence } from './lobbying';
import { absorb, mergerTerms } from './merger';
import { coin } from './money';
import { citiesServed, routeMiles } from './network';
import { CONGRESS, effectiveMood } from './politics';
import { WAR_MERGERS, WAR_PURCHASES } from './scenarios/japaneseWar';
import { controlBook, controlOf, freeze, inControl } from './warControls';
import { parOf, takeUpWork, trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// Orders about railroads. The law of August 1938 let the minister tell two
// companies to be one. He had a map of Japan in blocks with one railroad in
// each, and a letter was drafted for every president. Most of them signed. Mr.
// Goto had bought the shares beforehand and was glad to be told. Mr. Tsutsumi
// said that he would not, and did not, and the Hanshin, the Keisei and the
// Tobu came through under their own names as well. So a letter can be answered
// in three ways: go into the other company, offer to swallow it instead, or
// say no and see how often he asks.
//
// In 1943 and 1944 the state bought twenty-two private lines, for the coal or
// the cement at the end of them. It paid in bonds that could not be sold. The
// owners were told that they would have the lines back after the war, and all
// but one of them are the state's railroads to this day.

export type LetterAnswer = 'join' | 'lead' | 'hold';
export const LETTER_ANSWERS: readonly LetterAnswer[] = ['join', 'lead', 'hold'];
export type TakingAnswer = 'sign' | 'promise' | 'rails';
export const TAKING_ANSWERS: readonly TakingAnswer[] = ['sign', 'promise', 'rails'];

export const LETTERS_FROM = monthAt(1938, 8);
/** The month every road that has not been in a merger on the calendar has its letter. */
const LETTERS_REST = monthAt(1942, 9);
/** From here on the ministry does not ask three times. */
export const FINAL_FROM = monthAt(1944, 1);
const LETTERS_END = monthAt(1945, 1);
const OPEN_FOR = 2;
const AGAIN = 12;
/** What a refusal costs a road in coal, rails and copper that go to somebody else. */
export const HELD_WEAR = 0.05;
/** A road merged by order gets so much of what its shares are worth. */
export const BY_ORDER = 0.85;

/** The month a road that is on no list is taken, and the least length that is worth taking. */
const TAKE_REST = monthAt(1944, 5);
export const TAKE_MILES = 25;
export const PROMISE_LESS = 0.05;
/** What giving up one of its two tracks leaves of a road. */
export const RAILS_WEAR = 0.2;

const rail = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id);
const short = (state: RailGameState, id: string) => rail(state, id)?.short ?? id;
const friends = (state: RailGameState) => effectiveMood(state, CONGRESS) * 0.2 + Math.min(0.15, influence(state, CONGRESS) * 0.1) - state.notoriety / 300;
const clamp = (x: number) => Math.max(0.05, Math.min(0.92, x));
const drawn = (state: RailGameState, what: string, id: string) => hash(`${calendarNow(state)}|${state.seed}|${id}|${what}`);
const please = (state: RailGameState, by: number) => {
  const diet = state.legislatures?.[CONGRESS];
  if (diet) diet.mood = Math.max(-1, Math.min(1, diet.mood + by));
};

/** A private road with trains, and nobody's receiver in it. */
function whole(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  const rr = rail(state, id);
  return !!c && !c.crown && !c.lease && c.receivership <= 0 && !!rr && !rr.foreign && rr.segments.length > 0;
}

/** The road a letter would put with one of yours, and the month it was written. */
export function partnerFor(state: RailGameState, id: string): { with: string; at: number } | null {
  const now = (x: string) => {
    let y = x;
    for (let i = 0; i < 8 && state.merged?.[y]; i++) y = state.merged[y]!;
    return y;
  };
  const fit = (x: string) => x !== id && whole(state, x) && state.companies[x]!.controller !== PLAYER;
  const written = WAR_MERGERS.filter((m) => m.target === id || m.buyer === id).map((m) => ({ with: now(m.target === id ? m.buyer : m.target), at: monthAt(...m.at) })).filter((m) => m.at >= LETTERS_FROM && fit(m.with));
  if (written[0]) return written[0];
  // One railroad to a district, so it is the company with the most people in the towns that the two share.
  const { network } = worldOf(state);
  const towns = new Set(citiesServed(rail(state, id)!));
  const shared = (x: string) => citiesServed(rail(state, x)!).reduce((n, c) => {
    const town = towns.has(c) ? network.cities.get(c) : undefined;
    return town && !town.edge ? n + populationNow(state, town) : n;
  }, 0);
  const size = (x: string) => trailing(state.companies[x]!.results).gross;
  const best = Object.keys(state.companies).filter((x) => fit(x) && shared(x) > 0).sort((a, b) => shared(b) - shared(a) || size(b) - size(a))[0];
  return best ? { with: best, at: LETTERS_REST } : null;
}

// The letters.

export const letterOf = (state: Pick<RailGameState, 'japan'>) => controlOf(state)?.letter;

/** What a share of your road is worth in the other's, by the ministry's reckoning. */
export function joinRatio(state: RailGameState): number {
  const l = letterOf(state);
  return l ? mergerTerms(state, l.with, l.road, 'shares', 0)?.ratio ?? 0 : 0;
}

export function letterOdds(state: RailGameState, answer: LetterAnswer): number {
  const l = letterOf(state);
  if (!l || answer === 'join') return 1;
  const size = (id: string) => Math.max(1, trailing(state.companies[id]?.results ?? []).gross);
  if (answer === 'lead') return clamp(0.1 + 0.75 * (size(l.road) / (size(l.road) + size(l.with))) + friends(state));
  return clamp(0.25 + 0.15 * (controlOf(state)?.held?.[l.road]?.n ?? 0) + friends(state) - (l.final ? 0.1 : 0));
}

export function letterProblem(state: RailGameState, answer: LetterAnswer): string | null {
  const l = letterOf(state);
  if (!l || state.finished) return 'There is no letter to answer.';
  if (!LETTER_ANSWERS.includes(answer)) return 'There is nothing to do.';
  if (state.companies[l.road]?.controller !== PLAYER || !whole(state, l.road)) return 'You do not run the road.';
  if (answer !== 'hold' && !whole(state, l.with)) return 'The other company is no longer there.';
  return null;
}

/** Answer the ministry. The caller checks letterProblem. Mutates the state. */
export function answerLetter(state: RailGameState, answer: LetterAnswer, news: RailNews[]): void {
  const b = controlBook(state);
  const l = b.letter!;
  const mine = short(state, l.road);
  const other = short(state, l.with);
  const won = answer === 'join' || drawn(state, answer, l.road) < letterOdds(state, answer);
  delete b.letter;
  if (answer === 'join') {
    please(state, 0.1);
    state.notoriety = Math.max(0, state.notoriety - 4);
    absorb(state, l.with, l.road, 'shares', news, undefined, undefined, 0);
    news.push({ kind: 'control', railroad: l.with, text: `The ${mine} goes into the ${other}, for the war. The minister has sent a scroll. At the party for it there was one bottle of beer to every three presidents.` });
    return;
  }
  if (answer === 'lead' && won) {
    please(state, 0.03);
    absorb(state, l.road, l.with, 'shares', news, undefined, undefined, 0);
    news.push({ kind: 'control', railroad: l.road, text: `The minister does not mind which way round it is, so long as there is one letterhead. The ${other} comes into the ${mine}, share for share at the market. Its president has asked if he may keep his car, and there is no gasoline for it.` });
    return;
  }
  if (answer === 'hold' && won) {
    (b.spared ??= []).push(l.road);
    news.push({ kind: 'control', railroad: l.road, text: `You have told the ministry that the ${mine} was not built to be given away. The official who came had been told by his chief not to come back without a signature. He has come back without it, and there is another war to see to. The ${mine} is left alone.` });
    return;
  }
  // Refused, or refused you.
  if (l.final && whole(state, l.with)) {
    state.notoriety = Math.min(100, state.notoriety + 2);
    const at = (mergerTerms(state, l.with, l.road, 'shares', 0)?.ratio ?? 0) * BY_ORDER;
    absorb(state, l.with, l.road, 'shares', news, undefined, at, 0);
    news.push({ kind: 'control', railroad: l.with, text: `The minister has stopped asking. By an order under the law of 1938 the ${mine} is part of the ${other} from today, at ${Math.round(BY_ORDER * 100)} for each 100 that its shares were worth.` });
    return;
  }
  const h = ((b.held ??= {})[l.road] ??= { n: 0, next: 0 });
  h.n += 1;
  h.next = calendarNow(state) + AGAIN;
  const c = state.companies[l.road]!;
  c.condition = Math.max(0.2, c.condition - HELD_WEAR);
  please(state, -0.05);
  news.push({ kind: 'control', railroad: l.road, text: answer === 'lead'
    ? `The ministry thinks that the ${other} coming into the ${mine} would be the tail with the dog in its mouth. It is put off for a year. In the meantime the ${mine}'s copper has gone to somebody more helpful.`
    : `You have said no. The ministry is very sorry that the ${mine} will have no new rails this year, and hopes that you will think about it.` });
}

function writeLetters(state: RailGameState, news: RailNews[]): void {
  const now = calendarNow(state);
  if (now < LETTERS_FROM || now > LETTERS_END) return;
  const b = controlBook(state);
  if (b.letter || b.taking) return;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || !whole(state, id) || b.spared?.includes(id)) continue;
    const p = partnerFor(state, id);
    if (!p || now < Math.max(p.at, b.held?.[id]?.next ?? 0)) continue;
    const final = now >= FINAL_FROM;
    b.letter = { road: id, with: p.with, until: now + OPEN_FOR, ...(final ? { final } : {}) };
    const [mine, other] = [short(state, id), short(state, p.with)];
    news.push({ pop: 'mergerOrder', kind: 'control', railroad: id, text: b.held?.[id]
      ? `The Railway Ministry has written again about the ${mine} and the ${other}. ${final ? 'This time it is not a suggestion. There is an order drawn up behind it, with the date left blank.' : 'The paper is thinner than last year, and so is the politeness.'} A share of the ${mine} would be ${joinRatio(state).toFixed(2)} of a share of the ${other}.`
      : `The Railway Ministry writes about the ${mine} and the ${other}. There ought to be one railroad in each district, in the present situation, and it has the honor to suggest that these two should be it. The ${mine} would go into the ${other}, and a share of it would be ${joinRatio(state).toFixed(2)} of a share there. The law lets the minister say this in another tone. You have until the end of next month.` });
    return;
  }
}

// Lines taken for the war.

export const takingOf = (state: Pick<RailGameState, 'japan'>) => controlOf(state)?.taking;

/** What each share of a road would bring, in bonds at their face. */
export function takingEach(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c) return 0;
  const listed = WAR_PURCHASES.find((p) => p.id === id && p.war);
  const at = listed ? parOf(c) * listed.pct : Math.max(parOf(c) * 0.6, Math.min(parOf(c) * 1.3, c.price * 0.95));
  return Math.round(at * 100) / 100;
}

export function takingOdds(state: RailGameState, answer: TakingAnswer): number {
  const id = takingOf(state)?.road;
  if (!id || answer === 'sign') return 1;
  const listed = WAR_PURCHASES.some((p) => p.id === id && p.war);
  return clamp((answer === 'promise' ? 0.45 : 0.5 - (listed ? 0.25 : 0)) + friends(state));
}

export function takingProblem(state: RailGameState, answer: TakingAnswer): string | null {
  const t = takingOf(state);
  if (!t || state.finished) return 'There is nothing to answer.';
  if (!TAKING_ANSWERS.includes(answer)) return 'There is nothing to do.';
  return state.companies[t.road]?.controller === PLAYER ? null : 'You do not run the road.';
}

/** The state takes a road. What it owes you for your shares is written down and frozen. Mutates the state. */
export function takeForWar(state: RailGameState, id: string, each: number, news: RailNews[], text: (yours: string) => string): void {
  const held = state.holdings[id] ?? 0;
  const from = news.length;
  delete state.japan!.subscribed[id];
  takeForCrown(state, id, 'Japan', each, news, '');
  news.splice(from);
  const owed = Math.round(held * each);
  state.cash -= owed;
  freeze(state, owed);
  for (const q of state.projects) if (q.railroad === id) takeUpWork(q, state.companies[id]!.controller);
  news.push({ ...(owed > 0 ? { pop: 'crownBuy' as const } : {}), kind: 'control', railroad: id, text: text(owed > 0 ? ` You have ${coin(owed)} of them for your shares, in a book with your seal on it.` : '') });
}

/** Say what you will do about it. The caller checks takingProblem. Mutates the state. */
export function answerTaking(state: RailGameState, answer: TakingAnswer, news: RailNews[]): void {
  const b = controlBook(state);
  const id = b.taking!.road;
  const name = short(state, id);
  const miles = Math.round(routeMiles(rail(state, id)!));
  const won = answer === 'sign' || drawn(state, answer, id) < takingOdds(state, answer);
  const c = state.companies[id]!;
  let each = takingEach(state, id);
  delete b.taking;
  if (answer === 'rails' && won) {
    (b.kept ??= []).push(id);
    c.condition = Math.max(0.2, c.condition - RAILS_WEAR);
    news.push({ kind: 'control', railroad: id, text: `You have offered the ministry every rail that the ${name} can run without, and some that it cannot. The sidings are up, and the spare wire is down. The state has the iron and you have the railroad, or what is left of it.` });
    return;
  }
  if (answer === 'promise' && !won) each = Math.round(each * (1 - PROMISE_LESS) * 100) / 100;
  const promise = answer === 'promise' && won;
  please(state, answer === 'sign' ? 0.08 : -0.02);
  (b.taken ??= []).push({ name, miles, each, promise });
  takeForWar(state, id, each, news, (yours) => `The ${name} is the state's, at ${coin(each, 2)} a share, in war bonds that may not be sold.${yours} ${promise
    ? 'You have a letter that says it will be yours again when the war is won, with a seal and a signature. The official asked you to keep it somewhere dry.'
    : answer === 'promise' ? 'The official was asked to put the promise in writing. He was hurt, and has found an error in the price.'
      : answer === 'rails' ? 'The ministry has thanked you for the offer of the rails, and says that it will have them as well.' : 'You are told that it will be yours again when the war is won.'}`);
}

function takeLines(state: RailGameState, news: RailNews[]): void {
  const now = calendarNow(state);
  const b = controlBook(state);
  if (b.taking || b.letter || state.japan!.done.includes('taking-rest')) return;
  const mine = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && whole(state, id) && !b.kept?.includes(id));
  let id = WAR_PURCHASES.find((p) => p.war && now >= monthAt(...p.at) && mine.includes(p.id))?.id;
  if (!id && now >= TAKE_REST) {
    state.japan!.done.push('taking-rest');
    // Somebody else's gauge is of no use to the state.
    id = mine.filter((x) => rail(state, x)!.gauge === 'standard' && routeMiles(rail(state, x)!) >= TAKE_MILES).sort((x, y) => routeMiles(rail(state, y)!) - routeMiles(rail(state, x)!))[0];
  }
  if (!id) return;
  b.taking = { road: id, until: now + OPEN_FOR };
  news.push({ pop: 'lineTaken', kind: 'control', railroad: id, text: `An officer and a man from the Railway Ministry have come about the ${short(state, id)}. The state needs it for the war, and will take it at the end of next month. It would pay ${coin(takingEach(state, id), 2)} a share, where Kabutocho gives ${coin(state.companies[id]!.price, 2)}, and it would pay in war bonds. They have brought the contract, and the pen. They say that you will have the line back when the war is won.` });
}

/** The orders, by the month. Mutates the state. */
export function ordersMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.japan || !inControl(state)) return;
  const now = calendarNow(state);
  const b = controlOf(state);
  if (b?.letter && (now >= b.letter.until || letterProblem(state, 'hold'))) {
    if (letterProblem(state, 'hold')) delete b.letter;
    else answerLetter(state, 'hold', news);
  }
  if (b?.taking && (now >= b.taking.until || takingProblem(state, 'sign'))) {
    if (takingProblem(state, 'sign')) delete b.taking;
    else answerTaking(state, 'sign', news);
  }
  if (now >= LETTERS_FROM) {
    takeLines(state, news);
    writeLetters(state, news);
  }
}
