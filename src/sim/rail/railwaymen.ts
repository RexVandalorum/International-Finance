import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The railwaymen's unions, from the strike on the Taff Vale to the summer of
// 1911. For forty years the chairmen would not meet a union man. The North
// Eastern did, and found that he took his hat off like anybody else. Three
// times the question is put to you, for all your companies at once: what to do
// with a strike when the law might let you send in the bill, what to say to
// the movement of all grades in 1907, and how to end two days of August 1911.

export type MenQuestion = 'taff' | 'grades' | 'strike';
export type MenAnswer = 'sue' | 'settle' | 'recognize' | 'boards' | 'refuse' | 'hold';

export interface MenBooks {
  ask?: { kind: MenQuestion; until: number };
  taff?: 'sue' | 'settle';
  /** What you said in 1907. */
  grades?: 'recognize' | 'boards' | 'refuse';
  /** How your part of the strike of 1911 ended. */
  strike?: 'recognize' | 'settle' | 'hold';
}

export const MEN_ANSWERS: Record<MenQuestion, readonly MenAnswer[]> = { taff: ['sue', 'settle'], grades: ['recognize', 'boards', 'refuse'], strike: ['settle', 'recognize', 'hold'] };
/** What is done in your name if you say nothing. */
const SILENT: Record<MenQuestion, MenAnswer> = { taff: 'sue', grades: 'boards', strike: 'settle' };

export const TAFF_STRIKE = monthAt(1900, 8);
export const TAFF_RULED = monthAt(1901, 7);
/** The Trade Disputes Act. */
export const LAW_GIVEN_BACK = monthAt(1906, 12);
export const ALL_GRADES = monthAt(1907, 10);
const REFUSED_STRIKE = monthAt(1907, 12);
export const BOARD_AWARDS = monthAt(1909, 2);
export const RATES_GO_UP = monthAt(1913, 7);
export const TAFF_DAMAGES = 23_000;
/** A rise is this much on the wage scale. */
export const RISE = 0.05;
const RISE_MOST = 0.2;
/** Of a month's receipts, what the two days of 1911 cost a company, and one whose own union went back first. */
export const TWO_DAYS = 0.1;
export const ONE_DAY = 0.04;
export const HELD_MONTHS = 2;
/** What the Government let the companies put on their rates to pay for the peace. */
export const PEACE_RATES = 0.04;
/** While a union could be sued for a strike, men walked out this much less often. */
const SUED = 0.5;
/** Boards take some of the heat out of it, and a refusal puts some in. */
const BOARDS_COOL = 0.7;
const REFUSED_HEAT = 1.6;

const books = (state: RailGameState): MenBooks => (interestOf(state).men ??= {});
export const menOf = (state: Pick<RailGameState, 'interest'>): MenBooks => state.interest?.men ?? {};
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
/** The companies of yours with trains to stop. */
export const yourLines = (state: RailGameState): string[] => {
  const { network } = worldOf(state);
  return Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && !!network.railroads.get(id)?.segments.length);
};
const grossOf = (state: RailGameState, id: string) => {
  const r = state.companies[id]!.results.at(-1);
  return r ? Object.values(r.revenue).reduce((n, x) => n + (x ?? 0), 0) : 0;
};

/** The odds of a strike over wages in these years, against the usual. */
export function menFactor(state: RailGameState): number {
  if (!isInterest(state.scenarioId) || !historyOn(state)) return 1;
  const now = calendarNow(state);
  const g = menOf(state);
  const law = now > TAFF_RULED && now < LAW_GIVEN_BACK && g.taff !== 'settle' ? SUED : 1;
  const said = g.strike === 'hold' || (g.grades === 'refuse' && !g.strike) ? REFUSED_HEAT : g.grades === 'boards' || g.strike === 'settle' ? BOARDS_COOL : 1;
  return law * said;
}

export function menProblem(state: RailGameState, answer: MenAnswer): string | null {
  const ask = menOf(state).ask;
  if (!ask || state.finished || !yourLines(state).length) return 'Nobody is asking.';
  return MEN_ANSWERS[ask.kind].includes(answer) ? null : 'That is not what they asked.';
}

/** Everyone on a road is paid a little more. Mutates the state. */
function rise(state: RailGameState, id: string): void {
  const c = state.companies[id]!;
  c.wageLevel = Math.min(RISE_MOST, Math.round(((c.wageLevel ?? (c.wages === 'cut' ? -0.2 : 0)) + RISE) * 20) / 20);
  delete c.wages;
}

/** The odds that a road's men come out when you will not see them. */
export const refusedOdds = (state: RailGameState, id: string): number => {
  const c = state.companies[id]!;
  return Math.min(0.9, Math.max(0.1, 0.45 + 1.2 * (0.6 - (c.morale ?? 0.6))));
};

/** Give your answer. The caller checks menProblem. Mutates the state. */
export function answerMen(state: RailGameState, answer: MenAnswer, news: RailNews[], silent = false): void {
  const g = books(state);
  const kind = g.ask!.kind;
  delete g.ask;
  const lines = yourLines(state);
  const all = lines.length === 1 ? `your ${shortOf(state, lines[0]!)}` : 'your companies';
  if (kind === 'taff') {
    g.taff = answer as 'sue' | 'settle';
    const c = state.companies['taff-vale'];
    if (!c) return;
    if (answer === 'settle') {
      rise(state, 'taff-vale');
      news.push({ kind: 'event', railroad: 'taff-vale', text: `The signalman Ewington has his old box back, the men of your Taff Vale have their rise, and the coal is moving. Mr. Beasley had two hundred men from London standing by in a siding, and has sent them home. He says that you will live to regret it, and that he had been looking forward to the case.` });
      return;
    }
    c.strike = Math.max(c.strike ?? 0, 1);
    news.push({ kind: 'event', railroad: 'taff-vale', text: `${silent ? 'Having heard nothing from you, Mr. Beasley' : 'Mr. Beasley'} brings two hundred strangers down from London to work your Taff Vale, past pickets who have greased the rails. He has also gone to law against the union itself, which every lawyer he has asked tells him cannot be done.` });
    return;
  }
  if (kind === 'grades') {
    g.grades = answer as 'recognize' | 'boards' | 'refuse';
    if (answer === 'recognize') {
      for (const id of lines) { rise(state, id); state.companies[id]!.unions = 'recognize'; }
      news.push({ kind: 'politics', text: `Mr. Richard Bell comes up the front stairs and sits down with the board of ${all}. He turns out to have been a guard, and to know more about the working of the line than two of the directors. The other chairmen say that you have sold the pass.` });
    } else if (answer === 'boards') {
      news.push({ kind: 'politics', text: `${silent ? 'Mr. Lloyd George has signed for you as well as for the rest.' : `Mr. Lloyd George has your name on his paper for ${all}.`} The men will choose some of their own number to sit across a table from the managers, and if they cannot agree an arbitrator will do it for them. Nobody is to say the word union.` });
    } else {
      state.notoriety = Math.min(100, state.notoriety + 3);
      news.push({ kind: 'politics', text: `You tell Mr. Lloyd George that ${all} will deal with ${lines.length === 1 ? 'its' : 'their'} own servants, as ${lines.length === 1 ? 'it' : 'they'} always ${lines.length === 1 ? 'has' : 'have'}, and with nobody else. Every other chairman has signed. The men are counting votes.` });
    }
    return;
  }
  g.strike = answer as 'recognize' | 'settle' | 'hold';
  let lost = 0;
  for (const id of lines) {
    const c = state.companies[id]!;
    if (answer === 'hold') { c.strike = Math.max(c.strike ?? 0, HELD_MONTHS); continue; }
    const was = c.unions === 'recognize';
    if (!was) rise(state, id);
    if (answer === 'recognize') c.unions = 'recognize';
    const bill = Math.round((grossOf(state, id) * (was || answer === 'recognize' ? ONE_DAY : TWO_DAYS)) / 100) * 100;
    c.treasury -= bill;
    lost += bill;
  }
  if (answer === 'hold') {
    state.notoriety = Math.min(100, state.notoriety + 6);
    news.push({ kind: 'event', text: `The other companies have signed, and ${all} ${lines.length === 1 ? 'has' : 'have'} not. There are soldiers asleep in the first-class waiting rooms. Mr. Churchill has let it be known that he will not leave them there all winter.` });
  } else {
    news.push({ kind: 'event', text: answer === 'recognize'
      ? `You see the four secretaries yourself, by lamplight, in the board room, and the trains of ${all} are running by breakfast. It has cost ${coin(lost)}, and a rise where there had not been one. The other chairmen will not be dining with you for a while.`
      : `It is over by Saturday midnight. ${silent ? 'Nobody could find you, so Mr. Lloyd George signed as best he could.' : ''} The men go back, a Royal Commission is to look into the boards, and wages will go up. It has cost ${all} ${coin(lost)}. The Government has promised that the rates may go up to pay for it, and in time they will.`.replace('  ', ' ') });
  }
}

const running = (state: RailGameState) => { const { network } = worldOf(state); return Object.keys(state.companies).filter((id) => !!network.railroads.get(id)?.segments.length); };

/** The two days of August 1911, on every line in the country. Mutates the state. */
export function nationalStrike(state: RailGameState, news: RailNews[]): void {
  const mine = new Set(yourLines(state));
  for (const id of running(state)) {
    const c = state.companies[id]!;
    if (c.controller === PLAYER) continue;
    c.treasury -= Math.round((grossOf(state, id) * TWO_DAYS) / 100) * 100;
  }
  const told = 'In the hottest August anyone remembers the four railway unions have given the companies twenty-four hours, and after that every man is to come out. Two hundred thousand have. Mr. Churchill has sent soldiers to the junctions without waiting to be asked, and at Llanelly they have fired.';
  if (!mine.size) {
    news.push({ kind: 'event', text: `${told} It is settled in two days, on a Saturday night. The men are told that the boards will be looked into, and the companies that they may put a little on the rates to pay for it.` });
    return;
  }
  books(state).ask = { kind: 'strike', until: calendarNow(state) + 1 };
  const list = [...mine].map((id) => shortOf(state, id));
  news.push({ pop: 'men', kind: 'event', text: `${told} Nothing is moving on your ${list.length > 2 ? `${list.slice(0, 2).join(', ')} and other lines` : list.join(' and ')}. Mr. Lloyd George has the chairmen in one room at the Board of Trade and the unions in the next, and is running between them.` });
}

/** What the Lords said of the Taff Vale in July 1901. Mutates the state. */
export function taffRuling(state: RailGameState, news: RailNews[]): void {
  const c = state.companies['taff-vale'];
  if (menOf(state).taff === 'settle') {
    news.push({ kind: 'politics', text: 'The Attorney General is asked in the House whether a trade union could be sued for a strike. He says that it is an interesting question, and that he is glad nobody has ever put it to a court.' });
    return;
  }
  const mine = c?.controller === PLAYER;
  if (c) {
    c.price = Math.round(c.price * 1.03 * 8) / 8;
    if (mine) c.treasury += TAFF_DAMAGES;
  }
  news.push({ kind: 'politics', railroad: 'taff-vale', text: `The House of Lords has found that a trade union can be sued for what its members do. ${mine ? 'Your' : 'The'} Taff Vale will have twenty-three thousand pounds from the railwaymen for last summer's strike. Its general manager, Mr. Beasley, has been given a dinner. The unions have begun to give their money to the Labour party.` });
}

/** A month with the men. Mutates the state. */
export function menMonth(state: RailGameState, news: RailNews[]): void {
  const now = calendarNow(state);
  if (!historyOn(state) || now < TAFF_STRIKE) return;
  const g = books(state);
  const done = interestOf(state).done;
  if (g.ask && now >= g.ask.until) {
    if (yourLines(state).length) answerMen(state, SILENT[g.ask.kind], news, true);
    else delete g.ask;
  }
  const once = (k: string) => (done.includes(k) ? false : (done.push(k), true));
  if (now === TAFF_STRIKE && once('men-taff') && yourLines(state).includes('taff-vale')) {
    g.ask = { kind: 'taff', until: now + 1 };
    news.push({ pop: 'men', kind: 'event', railroad: 'taff-vale', text: 'A signalman called Ewington led a movement for higher pay on your Taff Vale, and has been moved to a box sixteen miles from his family. The rest of the men have come out over it, in the middle of the South African War, with the Admiralty waiting for coal. Mr. Beasley, your general manager, would like to break the strike and then send the union the bill.' });
  }
  if (now === ALL_GRADES && once('men-grades') && yourLines(state).length) {
    g.ask = { kind: 'grades', until: now + 1 };
    news.push({ pop: 'men', kind: 'politics', text: 'The railwaymen of all grades want eight hours for the men on the trains, ten for the rest, and two shillings a week. They want somebody to talk to about it as well, and that is the part the chairmen cannot stomach. Three men in four have voted to strike. Mr. Lloyd George of the Board of Trade, who is new, thinks that boards of conciliation might do. The North Eastern recognized the union years ago and says that nothing happened.' });
  }
  if (now === REFUSED_STRIKE && g.grades === 'refuse' && once('men-refused')) {
    const out = yourLines(state).filter((id) => !(state.companies[id]!.strike ?? 0) && hash(`${now}|${state.seed}|${id}|all grades`) < refusedOdds(state, id));
    for (const id of out) state.companies[id]!.strike = 1 + Math.floor(hash(`${now}|${state.seed}|${id}|how long`) * 2);
    news.push(out.length
      ? { pop: 'strike', kind: 'event', railroad: out[0]!, text: `The men of your ${out.map((id) => shortOf(state, id)).join(' and your ')} have come out, since nobody would tell them what else to do. Everybody else's trains are running.` }
      : { kind: 'event', text: 'Your men have voted, and have stayed at work by a narrow margin. They have kept the ballot papers.' });
  }
  if (now >= BOARD_AWARDS && g.grades === 'boards' && once('men-awards')) {
    const up = yourLines(state).filter((id) => (state.companies[id]!.wageLevel ?? 0) < RISE);
    for (const id of up) rise(state, id);
    if (up.length) news.push({ kind: 'finance', text: `Sir Edward Fry has sat for eighteen days to say what a North Western porter is worth, and the arbitrators on ${up.length === 1 ? `your ${shortOf(state, up[0]!)}` : 'your lines'} have followed him. Wages go up a little, and neither side is pleased, which he takes to be a good sign.` });
  }
  if (now >= RATES_GO_UP && once('men-rates')) {
    const c = interestOf(state).commission;
    for (const id of Object.keys(c?.frozen ?? {})) c!.frozen![id] = Math.round(c!.frozen![id]! * (1 + PEACE_RATES) * 10_000) / 10_000;
    for (const [id, x] of Object.entries(state.companies)) if (x.controller !== PLAYER && c?.frozen?.[id]) x.rateIndex = Math.round(x.rateIndex * (1 + PEACE_RATES) * 10_000) / 10_000;
    news.push({ kind: 'politics', text: `The Government keeps its promise of 1911. The companies may put ${Math.round(PEACE_RATES * 100)}% on their goods rates to pay for the men's rise, the first time anything of the kind has been allowed since 1892.${yourLines(state).length ? ' Yours are where you left them until you put them up.' : ''}` });
  }
}
