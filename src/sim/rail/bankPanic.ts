import { shutByName } from './houseDays';
import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { hash } from './executives';
import { coin } from './money';
import { CONGRESS } from './politics';
import { fileApart } from './worthBook';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The panic of 1927, and gold. The banks were still carrying the bills of
// firms the earthquake had ruined, and of a good many that had ruined
// themselves. On the fourteenth of March the finance minister told a committee
// of the Diet that the Watanabe Bank had shut that day. It had not. It shut the
// next. In April it was found that the Bank of Taiwan had lent one trading
// house, Suzuki, three hundred and fifty million yen, and the Fifteenth Bank,
// where the Emperor and the peers kept theirs, went with it. For two days
// every bank in the country was shut, and for three weeks nobody had to pay.
//
// Your own money is in a bank as well, and so is your roads'. Between March
// and April you may say where. Three years later the government put the yen
// back on gold at the old price, in the month it could least be afforded.

export type BankAnswer = 'move' | 'stay' | 'stand';
export const BANK_ANSWERS: readonly BankAnswer[] = ['move', 'stay', 'stand'];

export const SLIP = monthAt(1927, 3);
export const RUN = monthAt(1927, 4);
/** When what the shut banks can pay is paid. */
export const PAID_OUT = monthAt(1927, 12);
/** What it costs to take it all out in one afternoon, bills called in and the discount on them. */
const MOVE_COST = 0.02;
/** The odds that your bank is one of those that shut. */
export const SHUTS = 0.45;
/** What was in it, of your cash and your roads', and what comes back. */
export const IN_BANK = 0.35;
export const PAID_BACK = 0.6;
/** Standing by it takes a deposit, across the counter, where the crowd can see. */
export const SHOWN = 0.1;
const SHOWN_PAYS = 1.05;
/** The odds that a road you do not run has its money in the wrong one, and what it loses. */
const BOARDS_SHUT = 0.35;
const BOARDS_LOSE = 0.3;

/** Its line in the cash book, and the line the month in Japan is booked under. */
export const PANIC_LINE = 'The bank panic';
const MONTH_LINE = 'Mergers and foreclosures';

export interface BankBook {
  /** The month by which you must have said. */
  until?: number;
  answer?: BankAnswer;
  /** Paid in for show, and what is shut up in a bank that is shut, yours and by road. */
  shown?: number;
  yours?: number;
  roads?: Record<string, number>;
}

const mineOf = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER);
export const bankOpen = (state: RailGameState): boolean => state.japan?.bank?.until !== undefined && !state.finished;

export function bankCost(state: RailGameState, answer: BankAnswer): number {
  return Math.round(Math.max(0, state.cash) * (answer === 'move' ? MOVE_COST : answer === 'stand' ? SHOWN : 0));
}
export function bankProblem(state: RailGameState, answer: BankAnswer): string | null {
  if (!bankOpen(state)) return 'The banks are open, or shut, already.';
  if (!BANK_ANSWERS.includes(answer)) return 'There is nothing to do.';
  if (answer !== 'stay' && state.cash < 1000) return 'You have no cash to speak of.';
  return null;
}

/** Say what is to be done with your account. The caller checks bankProblem. Mutates the state. */
export function answerBank(state: RailGameState, answer: BankAnswer, news: RailNews[]): void {
  const b = state.japan!.bank!;
  const cost = bankCost(state, answer);
  delete b.until;
  b.answer = answer;
  state.cash -= cost;
  if (answer === 'move') {
    state.notoriety = Math.min(100, state.notoriety + 2);
    for (const id of mineOf(state)) {
      const c = state.companies[id]!;
      c.treasury -= Math.round(Math.max(0, c.treasury) * MOVE_COST);
    }
    news.push({ kind: 'personal', text: `Your money and your roads' have gone to the Mitsui Bank and the post office. It costs you ${coin(cost)} in bills sold in a hurry. The clerk who counted it out has asked, very politely, if you know something.` });
  } else if (answer === 'stand') {
    b.shown = cost;
    news.push({ kind: 'personal', text: `You walk through the crowd to the counter and pay in ${coin(cost)}. The manager bows until his forehead touches the marble. Several people have gone home, and several have joined the line behind you to see what you do next.` });
  } else news.push({ kind: 'personal', text: 'You leave your money where it is. It is a bank with bronze doors.' });
}

/** The banks shut, and yours is among them or is not. Mutates the state. */
function run(state: RailGameState, b: BankBook, news: RailNews[]): void {
  const said = b.answer ?? 'stay';
  delete b.until;
  b.answer = said;
  const shuts = hash(`1927|${state.seed}|your bank`) < SHUTS;
  if (said === 'move') return;
  if (!shuts) {
    if (said === 'stand') {
      const back = Math.round((b.shown ?? 0) * SHOWN_PAYS);
      state.cash += back;
      fileApart(state, PANIC_LINE, back, MONTH_LINE);
      delete b.shown;
      if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + 6);
      state.notoriety = Math.max(0, state.notoriety - 6);
      const diet = state.legislatures?.[CONGRESS];
      if (diet) diet.mood = Math.min(1, diet.mood + 0.08);
      news.push({ kind: 'personal', text: `Your bank opened again with the others on the twenty-fifth, with bundles of notes piled in the window. They are printed on one side only, because there was no time to do the back. You have your ${coin(back)}, and the chairman has sent a sea bream the length of a table.` });
    } else news.push({ kind: 'personal', text: 'Your bank opened again with the others on the twenty-fifth. The notes in the window are printed on one side only, because there was no time to do the back.' });
    return;
  }
  const held = Math.round(Math.max(0, state.cash) * IN_BANK);
  state.cash -= held;
  fileApart(state, PANIC_LINE, -held, MONTH_LINE);
  b.yours = held + (b.shown ?? 0);
  delete b.shown;
  b.roads = {};
  for (const id of mineOf(state)) {
    const c = state.companies[id]!;
    const sum = Math.round(Math.max(0, c.treasury) * IN_BANK);
    if (!sum) continue;
    c.treasury -= sum;
    b.roads[id] = sum;
  }
  const roads = Object.values(b.roads).reduce((n, x) => n + x, 0);
  news.push({ pop: 'bankShut', kind: 'personal', text: `The bronze doors of your bank have not opened, and there is a policeman in front of them. It had lent to the friends of its directors, and they to each other. It has ${coin(b.yours)} of yours${roads ? ` and ${coin(roads)} of your roads'` : ''}. You are told that something will be paid at the end of the year.` });
}

/** March to December 1927, and the gold of 1930. Mutates the state. */
export function bankMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !historyOn(state)) return;
  const now = calendarNow(state);
  if (now === SLIP && !g.done.includes('bank-slip')) {
    g.done.push('bank-slip');
    g.bank = { until: RUN };
    news.push({ pop: 'bankRun', kind: 'market', text: 'Mr. Kataoka, the finance minister, was being shouted at in committee, and said that the Watanabe Bank had shut its doors at noon. It had not. It had found the money at one. It shut the next morning, with thirty-seven million yen in it, and people are standing in the rain outside every small bank in Tokyo. The large ones have put more lamps on.' });
    shutByName(state, ['jp-watanabe'], news);
    return;
  }
  if (now === RUN && !g.done.includes('bank-run')) {
    g.done.push('bank-run');
    state.creditCrunch = Math.max(state.creditCrunch, 5);
    state.market *= 0.78;
    if (state.cycle) Object.assign(state.cycle, { strain: 0.05, warned: -1 });
    for (const [id, c] of Object.entries(state.companies)) {
      if (c.crown || c.controller === PLAYER) continue;
      const bad = hash(`1927|${state.seed}|bank|${id}`) < BOARDS_SHUT;
      if (bad) c.treasury -= Math.round(Math.max(0, c.treasury) * BOARDS_LOSE);
      c.price = Math.max(1, Math.round(c.price * (bad ? 0.82 : 0.92) * 8) / 8);
    }
    news.push({ pop: 'panic', kind: 'market', text: 'Suzuki, whose offices were burned for the price of rice in 1918, has stopped paying. It bought half of what crossed the sea in the war and never stopped buying. The Bank of Taiwan had lent it three hundred and fifty million yen, and has shut. On the twenty-first the Fifteenth Bank shut, where the Palace has its account. The cabinet has gone. Old Mr. Takahashi was fetched from his bed to be finance minister for six weeks. He shut every bank in the country for two days, and nobody need pay a debt until the thirteenth of May.' });
    shutByName(state, ['jp-taiwan', 'jp-fifteenth-bank'], news);
    run(state, (g.bank ??= {}), news);
    return;
  }
  const b = g.bank;
  if (b && now >= PAID_OUT && (b.yours || b.roads)) {
    const yours = Math.round((b.yours ?? 0) * PAID_BACK);
    state.cash += yours;
    fileApart(state, PANIC_LINE, yours, MONTH_LINE);
    let roads = 0;
    for (const [id, sum] of Object.entries(b.roads ?? {})) {
      const c = state.companies[id];
      if (!c) continue;
      c.treasury += Math.round(sum * PAID_BACK);
      roads += Math.round(sum * PAID_BACK);
    }
    delete b.yours;
    delete b.roads;
    news.push({ kind: 'personal', text: `Your old bank has paid sixty sen on the yen, and that is all that it will pay. It is ${coin(yours)} to you${roads ? ` and ${coin(roads)} to your roads` : ''}. The rest was in a sugar mill, a dockyard and a member of the House of Peers.` });
  }
}

/** What stands behind the doors of a bank that is shut, for the help and the tests. */
export const shutUp = (state: RailGameState): number => (state.japan?.bank?.yours ?? 0) + Object.values(state.japan?.bank?.roads ?? {}).reduce((n, x) => n + x, 0);

export const GOLD_BACK = monthAt(1930, 1);
/** How the shares of the electric roads took to gold. */
const GOLD_HIT = 0.9;

/** January 1930. Mutates the state. */
export function goldMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !historyOn(state) || calendarNow(state) !== GOLD_BACK || g.done.includes('gold')) return;
  g.done.push('gold');
  state.creditCrunch = Math.max(state.creditCrunch, 4);
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) if (!c.crown && network.railroads.has(id)) c.price = Math.max(1, Math.round(c.price * GOLD_HIT * 8) / 8);
  news.push({ pop: 'gold', kind: 'market', text: 'On the eleventh Japan went back to gold, at the price of 1897. There was a line at the Bank of Japan before it was light, and people came away with coins to show the children. Mr. Inoue, the finance minister, has worked for it for six months. He has had the country buy less, pay less and stand up straight. The men who know him say that he has opened his window in a hurricane. New York broke in October, and it buys the silk.' });
}
