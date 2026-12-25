import { actsMonth, type ActBooks } from './idleActs';
import { callsMonth, seedCalls, type CallBooks } from './shareCalls';
import { committeesMonth, type CommitteeBooks } from './committees';
import { PLAYER } from './control';
import { calendarNow, datedMergers, foundCompanies, historyOn, monthAt, openLines, type DatedBooks } from './datedHistory';
import { isInterest } from './era';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { BRITISH_GAUGE_CHANGES, BRITISH_NAMES } from './scenarios/britishCalendar';

// Britain after the Mania. The companies build the lines they built, on their
// dates, join when they joined and change their names when they did
// (datedHistory.ts keeps the calendar). What is left of the Mania falls due in
// the first years: calls on shares that are not paid up (shareCalls.ts), Acts
// that nobody has the money to use (idleActs.ts), and the accounts of
// Mr. Hudson and those who kept them the same way (committees.ts).

export interface InterestState extends DatedBooks, CallBooks, ActBooks, CommitteeBooks {}

export function interestOf(state: RailGameState): InterestState {
  return (state.interest ??= { subscribed: {}, opened: [], done: [], due: [], called: {}, acts: {}, committees: {} });
}

/** The opening books: the market after the panic of October, and every company with no track yet on paper. Mutates the state. */
export function seedInterest(state: RailGameState): void {
  if (!isInterest(state.scenarioId)) return;
  interestOf(state);
  if (historyOn(state) && !state.sandbox) {
    // The Bank's rate has come down from eight percent to four, and nobody wants a share at any price.
    state.market = MARKET_1848;
    state.economy = ECONOMY_1848;
    state.creditCrunch = CRUNCH_1848;
  }
  seedCalls(state);
}

/** How the City stood in January 1848, ten weeks after the panic, against an ordinary year. */
const MARKET_1848 = 0.9;
const ECONOMY_1848 = 0.95;
const CRUNCH_1848 = 5;

/** Companies take the names history gave them. Mutates the state. */
function names(state: RailGameState, g: InterestState, news: RailNews[]): void {
  for (const n of BRITISH_NAMES) {
    const k = `name-${n.id}-${n.at[0]}`;
    if (g.done.includes(k) || monthAt(...n.at) > calendarNow(state)) continue;
    g.done.push(k);
    if (!state.companies[n.id]) continue;
    state.renamed = { ...state.renamed, [n.id]: { name: n.name, short: n.short } };
    news.push({ kind: 'building', railroad: n.id, text: n.text });
  }
}

/** Broad gauge companies give it up. Mutates the state. */
function gauges(state: RailGameState, g: InterestState, news: RailNews[]): void {
  for (const n of BRITISH_GAUGE_CHANGES) {
    const k = `gauge-${n.id}`;
    if (g.done.includes(k) || monthAt(...n.at) > calendarNow(state)) continue;
    g.done.push(k);
    const c = state.companies[n.id];
    // Yours keeps the gauge you give it.
    if (!c || c.controller === PLAYER || worldOf(state).network.railroads.get(n.id)?.gauge !== 'broad') continue;
    state.gauges = { ...state.gauges, [n.id]: 'standard' };
    if (n.text) news.push({ kind: 'building', railroad: n.id, text: n.text });
  }
}

/** Britain's month. Mutates the state. */
export function interestMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId) || state.finished) return;
  const g = interestOf(state);
  if (historyOn(state)) {
    foundCompanies(state, news);
    datedMergers(state, news);
    names(state, g, news);
    gauges(state, g, news);
    openLines(state, news);
    actsMonth(state, news);
    committeesMonth(state, news);
  }
  callsMonth(state, news);
}
