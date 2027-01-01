import { housesSaid, leftIn, ownPart, runAbroad, runOn, shutNews, booksOf, openHouses, yoursWithAll } from './bankBooks';
import { bankHouse } from './bankHouses';
import { hash } from './executives';
import { aftermath, shaken, storyFalls, storyRun, wentToo } from './houseDays';
import type { RailGameState, RailNews } from './railGame';

// The days history had down for the great houses of Wall Street after the war.
// On each, depositors come for their money, and how many depends on the game.
// What happens then is up to the books (bankBooks.ts), so the famous failures
// are likely and not certain. The other countries' days are in houseDays.ts,
// and a map whose market never had the house of the story keeps the story.

const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** This game's luck with a date, 0 to 1. */
const luck = (state: RailGameState, what: string) => hash(`${state.seed}|press|${what}`);

/** How far trade and the market sink below the usual in the years after 1873, at the worst; and the month they may mend, January 1879. */
export const LONG_DEPRESSION = { economy: 0.2, market: 0.32 };
const RESUMPTION = 1879 * 12;

/** What the autumn of 1873 asks of every house: the crops take money west, and Vienna has stopped lending. */
const press1873 = (state: RailGameState) => 0.18 + 0.15 * luck(state, '1873');

/** The part of the country's deposits that shut this month. */
const shutPart = (state: RailGameState) => (state.bankBooks?.run?.at === monthOf(state) ? state.bankBooks.run.part : 0);

/** Hard times, as deep as the run went. At a depth of 1 they are those of 1873. */
function hardTimes(state: RailGameState, depth: number, months: number): void {
  state.market *= 1 - 0.27 * depth;
  state.economy = Math.max(0.72, state.economy - 0.08 * depth);
  state.creditCrunch = Math.max(state.creditCrunch, Math.round(18 * depth));
  state.trend = { economy: 1 - 0.2 * depth, market: 1 - 0.2 * depth, months };
  if (state.cycle) Object.assign(state.cycle, { strain: 0.05, warned: -1 });
}

/** September 1873. Mutates the state. */
export function autumn1873(state: RailGameState, news: RailNews[]): void {
  const was = yoursWithAll(state);
  const jay = bankHouse('cooke')?.id;
  const cookeOpen = !!jay && !!booksOf(state).houses[jay] && !booksOf(state).houses[jay]!.shut;
  const shut = runOn(state, press1873(state), ...storyRun(state, '1873', jay));
  const depth = Math.min(1, 0.32 + 1.5 * shutPart(state));
  hardTimes(state, depth, Math.round(20 + 40 * depth));
  // However many houses go, it is the Long Depression: trade and the market stay down until specie payments resume in January 1879.
  const slump = 0.5 + 0.5 * depth;
  state.trend = { economy: 1 - LONG_DEPRESSION.economy * slump, market: 1 - LONG_DEPRESSION.market * slump, months: Math.max(state.trend!.months, RESUMPTION - monthOf(state)) };
  if (!shut.length) {
    news.push({ pop: 'panic', kind: 'event', text: `Money is lent on Wall Street at half of one percent a day, and there is a line outside every banking house in Nassau Street. ${cookeOpen ? 'Jay Cooke and Company pays whoever asks, and is open again in the morning' : 'By the end of the week every one of them is still open'}. But the houses will put no more into new railroads, and hard times are coming all the same.` });
    return;
  }
  const cooke = !!jay && shut.includes(jay);
  const first = cooke ? jay : shut[0]!;
  const rest = shut.filter((id) => id !== first);
  const exchange = shutPart(state) > 0.15 ? ', and the Stock Exchange shuts for ten days' : '';
  const opens = cooke ? `Jay Cooke and Company closes its doors over the Northern Pacific's bonds${exchange}.` : `${cap(bankHouse(first)!.said)} closes its doors${exchange}.`;
  const others = ` ${wentToo(rest) || 'No other great house goes with it.'}`;
  const stands = !cooke && cookeOpen ? ' Jay Cooke and Company, which everyone thought the weakest of them, pays whoever asks.' : '';
  news.push({ pop: 'panic', kind: 'event', text: `Panic. ${opens}${others}${stands} Banks call their loans, and the bond market is closed to all but the strongest roads.` });
  aftermath(state, shut, was, news);
}

/** Whether a man with his ear to the door would hear of a panic in the autumn of 1873. */
export const panic1873Due = (state: RailGameState): boolean => {
  const jay = bankHouse('cooke')?.id;
  return (storyFalls(state, '1873') && !!jay && !!booksOf(state).houses[jay] && !booksOf(state).houses[jay]!.shut) || runOn(structuredClone(state), press1873(state), ...storyRun(state, '1873', jay)).length > 0;
};

/** Black Friday, for the houses that deal on the Exchange. Mutates the state. */
export function goldFriday(state: RailGameState, news: RailNews[]): void {
  const was = yoursWithAll(state);
  const shut = runOn(state, 0.05 + 0.05 * luck(state, '1869'), ...storyRun(state, '1869', bankHouse('lockwood')?.id));
  if (shut.length) news.push(shutNews(state, shut, was));
}

/** May 1866, in Lombard Street. Mutates the state. */
export function lombardStreet(state: RailGameState, news: RailNews[]): void {
  if (!bankHouse('overend') || (storyFalls(state, '1866') && runAbroad(state, 'overend', 0, true))) {
    state.market *= 0.92;
    news.push({ kind: 'event', text: 'Overend, Gurney and Company fails in London. British money pulls back from American railroad bonds and shares slip.' });
  } else {
    state.market *= 0.97;
    news.push({ kind: 'event', text: 'There is a run on Overend, Gurney and Company in London. The Bank of England stands behind it, and by Saturday the line has gone home. American bonds slip a little and come back.' });
  }
}

/** May 1884. Mutates the state. */
export function may1884(state: RailGameState, news: RailNews[]): void {
  const was = yoursWithAll(state);
  const known = !!bankHouse('grant-ward');
  const shut = runOn(state, 0.1 + 0.12 * luck(state, '1884'), ...storyRun(state, '1884', known ? bankHouse('grant-ward')?.id : undefined));
  const marine = booksOf(state).houses.marine;
  if (shut.includes('grant-ward') && marine && !marine.shut && ownPart(state, bankHouse('marine')!, marine) < 0) shut.push(...runOn(state, 0.02, 'marine'));
  const depth = Math.min(0.75, (shut.length || !known ? 0.35 : 0.15) + 1.5 * shutPart(state));
  hardTimes(state, depth, Math.round(6 + 24 * depth));
  if (!known) {
    news.push({ pop: 'panic', kind: 'event', text: 'Panic. Grant and Ward, the firm of the General\'s son, fails with its partner Ward a swindler, and the Marine Bank goes with it. The president of the Metropolitan Bank flees, and railroad shares are thrown over by the thousand.' });
    aftermath(state, shut, was, news);
    return;
  }
  if (!shut.length) {
    news.push({ kind: 'event', text: 'Railroad shares are thrown over by the thousand in May, and there is talk about half the houses in Wall Street. All of them open the next morning.' });
    return;
  }
  const grant = shut.includes('grant-ward');
  const rest = shut.filter((id) => id !== 'grant-ward');
  news.push({ pop: 'panic', kind: 'event', text: grant
    ? `Panic. Grant and Ward, the firm of the General's son, fails with its partner Ward a swindler${rest.length ? `, and ${housesSaid(rest)} ${rest.length > 1 ? 'go' : 'goes'} with it` : ''}. Railroad shares are thrown over by the thousand.`
    : `Panic. ${cap(housesSaid(shut))} ${shut.length > 1 ? 'shut' : 'shuts'}, and railroad shares are thrown over by the thousand.` });
  aftermath(state, shut, was, news);
}

/** November 1890, in Bishopsgate. Mutates the state. */
export function bishopsgate(state: RailGameState, news: RailNews[]): void {
  if (!bankHouse('baring') || (storyFalls(state, '1890') && runAbroad(state, 'baring', 0, true))) {
    state.market *= 0.9;
    state.creditCrunch = Math.max(state.creditCrunch, 6);
    news.push({ kind: 'event', text: 'Baring Brothers of London is found to be ruined by Argentine loans, and the Bank of England must save it. London sells American railroad shares to raise money, and call money in New York touches 186 percent.' });
    shaken(state, 0.06, news);
  } else {
    state.market *= 0.97;
    news.push({ kind: 'event', text: 'Buenos Ayres has stopped paying its interest, and the cable is full of talk about Baring Brothers of London. The house finds four millions in gold in a week, tells nobody where, and goes on.' });
  }
}

/** A panic of the boom's own making begins at the weakest house. Who it was, who went with it, and what is said of them after. Mutates the state. */
export function boomBreaks(state: RailGameState, depth: number): { first: string; rest: string; after: RailNews[] } | null {
  const weakest = openHouses(state).filter(({ h }) => !h.abroad).map(({ h, b }) => ({ id: h.id, left: leftIn(state, h, b) })).sort((a, z) => a.left - z.left)[0];
  if (!weakest) return null;
  const was = yoursWithAll(state);
  const shut = runOn(state, 0.08 + 0.12 * depth, weakest.id);
  const after: RailNews[] = [];
  aftermath(state, shut, was, after);
  const [first, ...others] = shut;
  return { first: bankHouse(first!)!.said, rest: wentToo(others), after };
}
