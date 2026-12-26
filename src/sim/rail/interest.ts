import './britishParties';
import { britishContractorsMonth, type GeneralPaper } from './boom';
import { linesMonth, type ContractBooks } from './contractLines';
import { financeMonth, type FinanceBooks } from './financeHouses';
import { actsMonth, type ActBooks } from './idleActs';
import { callsMonth, seedCalls, type CallBooks } from './shareCalls';
import { londonMonth, seedLondon, type LondonBooks } from './london';
import { committeesMonth, type CommitteeBooks } from './committees';
import { brakesMonth, type BrakeBooks } from './brakes';
import { commissionMonth, type CommissionBooks } from './commission';
import { docksMonth, seedDocks, type DockBooks } from './docks';
import { greatWorksMonth, type GreatBooks } from './greatWorks';
import { raceMonth, type RaceBooks } from './raceNorth';
import { menMonth, type MenBooks } from './railwaymen';
import { floatYours, tubesMonth, type TubeBooks } from './tubes';
import { tunnelMonth, type TunnelBooks } from './tunnel';
import { guaranteeMonth, type GuaranteeBooks } from './barings';
import { PLAYER } from './control';
import { calendarNow, datedMergers, foundCompanies, historyOn, monthAt, openLines, type DatedBooks } from './datedHistory';
import { isInterest } from './era';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { powersMonth, seedClearing, type PowerBooks } from './runningPowers';
import { treatiesMonth, type TreatyBooks } from './treaties';
import { BRITISH_GAUGE_CHANGES, BRITISH_NAMES } from './scenarios/britishCalendar';

// Britain after the Mania. The companies build the lines they built, on their
// dates, join when they joined and change their names when they did
// (datedHistory.ts keeps the calendar). What is left of the Mania falls due in
// the first years: calls on shares that are not paid up (shareCalls.ts), Acts
// that nobody has the money to use (idleActs.ts), and the accounts of
// Mr. Hudson and those who kept them the same way (committees.ts). After that
// they fight over one another's districts, sign treaties (treaties.ts), and
// run their trains over one another's rails (runningPowers.ts). From the
// seventies the State takes a hand: commissioners hear the traders
// (commission.ts), and the brake is made law (brakes.ts), while the companies
// bridge the firths (greatWorks.ts), fight for the coal (docks.ts) and race
// one another to Scotland (raceNorth.ts). In the last years London goes
// electric (tubes.ts), the men combine (railwaymen.ts), and somebody asks the
// House once more for a tunnel to France (tunnel.ts).

export interface InterestState extends DatedBooks, CallBooks, ActBooks, CommitteeBooks, TreatyBooks, PowerBooks, ContractBooks, FinanceBooks {
  /** Shares given to the general contractors, by road (boom.ts). */
  paper?: Record<string, GeneralPaper>;
  /** The companies' termini in London (london.ts). */
  london?: LondonBooks;
  /** Complaints before the Railway Commissioners, and the rates they and Parliament hold down (commission.ts). */
  commission?: CommissionBooks;
  /** The block, the lock and the brake (brakes.ts). */
  brakes?: BrakeBooks;
  /** The Settle line, the Tay, the Severn and the Forth (greatWorks.ts). */
  great?: GreatBooks;
  /** The races to the North (raceNorth.ts). */
  race?: RaceBooks;
  /** Coal docks (docks.ts). */
  docks?: DockBooks;
  /** Your name on the Bank's paper for Barings (barings.ts). */
  guarantee?: GuaranteeBooks;
  /** Electricity under London, the tubes' Acts and the omnibuses (tubes.ts). */
  tubes?: TubeBooks;
  /** The unions, and what you said to them (railwaymen.ts). */
  men?: MenBooks;
  /** The bill for a tunnel to France (tunnel.ts). */
  tunnel?: TunnelBooks;
  /** Railway men you put into the House of Commons at the last general election. */
  seats?: number;
}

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
  seedClearing(state);
  seedLondon(state);
  seedDocks(state);
}

/** How the City stood in January 1848, ten weeks after the panic, against an ordinary year. */
const MARKET_1848 = 0.9;
const ECONOMY_1848 = 0.95;
const CRUNCH_1848 = 5;

/** What the City thought of railway shares, against an ordinary year, until the Mania was forgotten: at the bottom in the autumn of 1849, after Hudson. */
const GLOOM: [year: number, market: number][] = [[1848, 0.9], [1848.3, 0.8], [1849, 0.8], [1849.8, 0.6], [1850.4, 0.62], [1851.4, 0.8], [1852.2, 1]];
/** How far the market goes toward that in a month. */
const GLOOM_PULL = 0.5;

function gloom(state: RailGameState): void {
  const y = calendarNow(state) / 12;
  const k = GLOOM.findIndex(([at]) => at > y);
  if (state.sandbox || k < 1) return;
  const [a, b] = [GLOOM[k - 1]!, GLOOM[k]!];
  state.market += GLOOM_PULL * (a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]) - state.market);
}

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

/** Broad gauge companies lay a third rail, and give the broad gauge up. Mutates the state. */
function gauges(state: RailGameState, g: InterestState, news: RailNews[]): void {
  for (const n of BRITISH_GAUGE_CHANGES) {
    const k = `gauge-${n.id}-${n.at[0]}`;
    if (g.done.includes(k) || monthAt(...n.at) > calendarNow(state)) continue;
    g.done.push(k);
    const c = state.companies[n.id];
    // Yours keeps the gauge you give it.
    const has = worldOf(state).network.railroads.get(n.id)?.gauge;
    if (!c || c.controller === PLAYER || !has || has === 'standard') continue;
    if (has !== n.to) state.gauges = { ...state.gauges, [n.id]: n.to };
    if (n.text) news.push({ kind: 'building', railroad: n.id, text: n.text });
  }
}

/** Britain's month. Mutates the state. */
export function interestMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId) || state.finished) return;
  const g = interestOf(state);
  // The gangs are paid before the line is looked for.
  linesMonth(state, news);
  if (historyOn(state)) {
    floatYours(state, news);
    foundCompanies(state, news);
    datedMergers(state, news);
    names(state, g, news);
    gauges(state, g, news);
    openLines(state, news);
    actsMonth(state, news);
    committeesMonth(state, news);
    gloom(state);
  }
  londonMonth(state, news);
  callsMonth(state, news);
  britishContractorsMonth(state, news);
  financeMonth(state, news);
  brakesMonth(state, news);
  raceMonth(state, news);
  guaranteeMonth(state, news);
  menMonth(state, news);
  tunnelMonth(state, news);
  tubesMonth(state, news);
  treatiesMonth(state, news);
  commissionMonth(state, news);
  docksMonth(state, news);
  greatWorksMonth(state, news);
  powersMonth(state, news);
}
