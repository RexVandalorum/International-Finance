import { japanMonth } from './japan';
import { reporterPortrait } from './npcPortraits';
import { captureOperatingClose, publishClose, type RoadClose } from './monthClose';
import { daysIn } from './calendar';
import { accrueOperatingDay } from './localAccrual';
import { datedNews, dateAt, lastDate } from './chronology';
import { routeBillsMonth } from './routeBills';
import { edgeMonth } from './edgeTowns';
import { chanceHistoryMonth } from './randomHistory';
import { snapTills, watchTills } from './receiverWatch';
import { watchWages } from './wagesWatch';
import { keepWorld } from './worldBook';
import { cashClerk, keepWorthSnap } from './worthBook';
import { closeCarriageYear } from './carriage';
import { DIVIDENDS, keepYearPage } from './yearbook';
import { newsEdgeMonth } from './newsEdge';
import { managerMonth } from './manager';
import { claimsMonth } from './claims';
import { logRoads } from './roadLog';
import { speculatorsMonth } from './speculators';
import { bondMarketMonth } from './bondMarket';
import { schemesMonth } from './schemes';
import { agentsMonth } from './agents';
import { agentJobsMonth } from './agentJobs';
import { officersMonth } from './officers';
import { lendingMonth, requestsMonth } from './lending';
import { railShortMonth } from './railShort';
import { scripHalf } from './scrip';
import { pressMonth } from './press';
import { rebateOut, rebatesMonth } from './rebates';
import { freightMonth } from './freightSchemes';
import { meetHousehold, checkRuin } from './shortfall';
import { socialMonth } from './social';
import { backgroundMonth } from './backgrounds';
import { cycleMonth } from './cycle';
import { housesMonth } from './bankBooks';
import { autoSplits, callBoards, closeMeetings, openMeetings, seatDirectors } from './board';
import { loanMonth } from './loans';
import { milestoneNews } from './ending';
import { lastMonth, privateAgeMonth } from './privateAge';
import { streetMonth } from './street';
import { prospectsMonth } from './prospects';
import { personalMonth } from './personal';
import { baronMergersMonth } from './baronMergers';
import { directorLoansMonth } from './directorLoans';
import { lendersMonth } from './lenders';
import { Rng } from '../rng';
import {
  defendLines,
} from './control';
import { rivalMeetings, rivalsMonth } from './rivals';
import { laborMonth } from './labor';
import { bondBlocksMonth } from './bondBlocks';
import { wreckingMonth } from './wrecking';
import { booksOut, judgeOut, reckoning, rivalTricks } from './darkArts';
import { accidents, timeline } from './events';
import { politicsMonth } from './politics';
import { partiesMonth } from './parties';
import { membersMonth } from './members';
import { politiciansMonth } from './politicians';
import {
  executivesMonth, workforceMonth
  ,
} from './executives';
import {
  shellMonth,

  ringTalk,
} from './shell';
import { indianaMonth } from './indiana';
import './gateway';
import { raceMonth } from './race';
import { consolidationsMonth } from './consolidation';
import { electionsMonth } from './elections';
import { rivalWorks, worksMonth } from './works';
import { federalMonth } from './federal';
import { gainsMonth } from './lobbying';
import { opinionMonth } from './opinion';
import { shippersMonth } from './shippers';
import { officeMonth } from './office';
import { bossesMonth } from './bosses';
import { favoursMonth } from './favours';
import { leasesMonth } from './leases';
import { trunksMonth } from './trunks';
import { terminalsMonth } from './terminals';
import { armyMonth, rebuildMonth } from './reconstruction';
import { endorsementsMonth, redemptionMonth } from './endorsements';
import { convictsMonth } from './convicts';
import { associationMonth } from './association';
import { holdingsMonth } from './holding';
import { stateBillsMonth } from './stateBills';
import { lobbyistMonth } from './lobbyist';
import { legalMonth } from './legal';
import { lifeMonth } from './succession';
import { adviceMonth } from './advice';
import { worksOfficerMonth } from './worksOfficer';
import { marginMonth } from './margin';
import { judgesMonth } from './charters';
import { regaugeMonth } from './gauge';
import { mineralRoadsMonth } from './mineralRoads';
import { germanyMonth } from './germany';
import { interestMonth } from './interest';
import { newSouthMonth } from './newSouth';
import { morganMonth } from './morgan';
import { cottonMonth } from './cotton';
import { gaugeDayMonth } from './gaugeDay';
import { bridgesMonth } from './bridges';
import { brokerMonth } from './broker';
import { promotersMonth } from './promoters';
import { lapseOrders, runOrders } from './orders';
import { exchangeMonth } from './exchange';
import { growCities } from './growth';
import { resourcesMonth } from './resources';
import { capitalistsMonth } from './capitalists';
import { lotsMonth } from './townLots';
import { promotePlaces } from './promotion';
import { complicityMonth } from './complicity';
import { corpOfficersMonth } from './corpOfficers';
import { industryMonth } from './industry';
import { companiesMonth, otherCompaniesMonth } from './companyShares';
import { firmsClose, firmShortsMonth, listingsMonth } from './firmMarket';
import { firmMeetings, siegesMonth } from './firmControl';
import { incorporations } from './otherFirms';
import { baronIndustryMonth } from './baronIndustry';
import { managersMonth } from './worksAdvice';
import { shippingMonth } from './shipping';
import { lineOfficersMonth } from './lineOfficers';
import { harvestNews, regionMarketsMonth } from './regionMarkets';
import { earningsNews, priceNews } from './marketWord';
import { wagesMonth } from './regionWages';
import { taxRollsMonth } from './taxRolls';
import { roadUse } from './worksFinance';
import { yearlyPriceChange } from './prices';
import { nationOf } from './era';
import { shockNews } from './marketShocks';
import { YEARLY_RATE_DRIFT, YEARLY_COST_DRIFT, RATE_SQUEEZE, worldOf, getRailScenario, type RailNews, type NewsFrom, sentBy, stampDays, type RailGameState, bondsMonth, railNetWorth, fillPrice, roadDelays, operate, closeHalf, movePrices, moveConditions, rivalDoubling, plantNews, buildLines, accrueConstructionDay, checkSolvency, advance, roadNames, seasonNews } from './railGame';
import { memoryMonth } from './politicalMemory';
import { backlashMonth } from './backlash';
import { budgetsMonth } from './budgets';
import { blocTimesMonth } from './blocTimes';
import { monopoliesMonth } from './monopolies';

/** What a stage of the month works on. */
export interface MonthWork {
  /** The month's new state. */
  next: RailGameState;
  /** The state the month started from. */
  state: RailGameState;
  rng: Rng;
  news: RailNews[];
}

/**
 * One stage of the month: a system's monthly work. `book` names the line of
 * the cash book that takes the change in your cash since the last stage that
 * booked; a stage without it books with the next one that has one.
 */
export interface MonthStage {
  name: string;
  run: (m: MonthWork) => void;
  book?: string;
}

const shorts = (s: RailGameState) => Object.fromEntries(worldOf(s).scenario.railroads.map((r) => [r.id, r.short]));
/** Run a system's work and tag the news it sends with the agent who sent it. */
const from = (who: NewsFrom, run: (m: MonthWork) => void) => (m: MonthWork) => { const at = m.news.length; const portrait=reporterPortrait(m.next,who); run(m); sentBy(m.news, at, who,portrait); };
/** A rival baron's buying moves the price as yours would. */
const baronBuys = (next: RailGameState) => (id: string, shares: number) => {
  const c = next.companies[id]!;
  const cost = fillPrice(c, shares, 'buy') * shares;
  c.price = Math.round(fillPrice(c, shares, 'buy') * 8) / 8;
  return cost;
};

/**
 * The month, stage by stage, in the order it runs. The order matters: each
 * stage draws on the month's random stream (except where it keeps a side
 * stream of its own), and later stages take what the earlier ones did as
 * given. A new system adds its stage here.
 */
export const MONTH_STAGES: readonly MonthStage[] = [
  { name: 'executives', run: ({ next, news }) => executivesMonth(next, shorts(next), news, roadDelays(next)) },
  { name: 'officers', run: ({ next, news }) => officersMonth(next, news) },
  { name: 'workforce', run: ({ next, news }) => workforceMonth(next, shorts(next), news) },
  { name: 'labor', run: ({ next }) => laborMonth(next) },
  { name: 'advice', run: ({ next, news }) => adviceMonth(next, news), book: 'Salaries and fees' },
  { name: 'redemption', run: ({ next, news }) => redemptionMonth(next, news) },
  { name: 'parties', run: ({ next, news }) => partiesMonth(next, news) },
  { name: 'members', run: ({ next }) => membersMonth(next) },
  { name: 'politics', run: ({ next, news }) => politicsMonth(next, news) },
  { name: 'federal', run: ({ next, rng, news }) => federalMonth(next, rng, news) },
  { name: 'stateBills', run: ({ next, rng, news }) => stateBillsMonth(next, rng, news) },
  { name: 'bosses', run: ({ next, rng, news }) => bossesMonth(next, rng, news) },
  { name: 'favours', run: ({ next, rng, news }) => favoursMonth(next, rng, news) },
  { name: 'elections', run: ({ next, rng, news }) => electionsMonth(next, rng, news) },
  { name: 'politicians', run: ({ next, news }) => {
    memoryMonth(next, news);
    politiciansMonth(next);
  } },
  { name: 'office', run: ({ next, rng, news }) => officeMonth(next, rng, news), book: 'Politics' },
  { name: 'operate', run: ({ next, rng }) => operate(next, rng) },
  { name: 'shippers', run: ({ next, news }) => shippersMonth(next, news) },
  { name: 'leases', run: ({ next, news }) => leasesMonth(next, news) },
  { name: 'plantNews', run: ({ next, news }) => plantNews(next, news) },
  { name: 'timeline', run: ({ next, news }) => timeline(next, news) },
  { name: 'consolidations', run: ({ next, news }) => consolidationsMonth(next, news), book: 'Consolidations of your roads' },
  { name: 'accidents', run: ({ next, rng, news }) => accidents(next, rng, news) },
  { name: 'opinion', run: ({ next, news }) => opinionMonth(next, news), book: 'Other business' },
  { name: 'lobbyist', run: from('lobby', ({ next, rng, news }) => lobbyistMonth(next, rng, news)), book: 'Lobbying and bribes' },
  { name: 'backlash', run: ({ next, news }) => backlashMonth(next, news), book: 'Lobbying and bribes' },
  { name: 'agents', run: ({ next, news }) => agentsMonth(next, news), book: 'Your press men and detectives' },
  { name: 'gains', run: ({ next }) => gainsMonth(next) },
  { name: 'judges', run: ({ next }) => judgesMonth(next), book: 'Lawyers, judges and claims' },
  { name: 'buildLines', run: ({ next, rng, news }) => buildLines(next, rng, news) },
  { name: 'works', run: ({ next, news }) => worksMonth(next, news) },
  { name: 'worksOfficer', run: ({ next, news }) => worksOfficerMonth(next, news) },
  { name: 'rivalWorks', run: ({ next, rng, news }) => rivalWorks(next, rng, news) },
  { name: 'rivalDoubling', run: ({ next, rng, news }) => rivalDoubling(next, rng, news) },
  { name: 'regauge', run: ({ next, news }) => regaugeMonth(next, news) },
  { name: 'gaugeDay', run: ({ next, news }) => gaugeDayMonth(next, news) },
  { name: 'routeBills', run: ({ next, news }) => routeBillsMonth(next, news) },
  {
    name: 'endorsements',
    run: ({ next, news }) => {
      // State aid draws from a stream of its own, so the rest of the month runs as it would without it.
      endorsementsMonth(next, new Rng((next.rngState ^ 0x6c8e9cf5) >>> 0), news);
    },
    book: 'Your cut of endorsed bonds',
  },
  { name: 'convicts', run: ({ next, news }) => convictsMonth(next, new Rng((next.rngState ^ 0x1b56c4e9) >>> 0), news), book: 'Leased convicts' },
  { name: 'bridges', run: ({ next, news }) => bridgesMonth(next, news), book: 'Building and charters' },
  { name: 'lenders', run: ({ next, news }) => lendersMonth(next, news) },
  { name: 'directorLoans', run: ({ next, news }) => directorLoansMonth(next, news), book: 'Interest and repayments on directors\' loans' },
  { name: 'bonds', run: ({ next, news }) => bondsMonth(next, news), book: 'Other business' },
  { name: 'wrecking', run: ({ next, rng, news }) => wreckingMonth(next, rng, news), book: 'Coupons on railroad bonds' },
  {
    name: 'halfYear',
    run: ({ next, news }) => {
      if (next.month !== 6 && next.month !== 12) return;
      closeHalf(next, news);
      scripHalf(next, news);
    },
    book: DIVIDENDS,
  },
  { name: 'solvency', run: ({ next, rng, news }) => checkSolvency(next, rng, news) },
  { name: 'indiana', run: ({ next, news }) => indianaMonth(next, news) },
  { name: 'trunks', run: ({ next, news }) => trunksMonth(next, news) },
  { name: 'edgeLines', run: ({ next, news }) => edgeMonth(next, getRailScenario(next.scenarioId), news) },
  { name: 'terminals', run: ({ next, news }) => terminalsMonth(next, news) },
  { name: 'rebuild', run: ({ next, news }) => rebuildMonth(next, news) },
  { name: 'army', run: ({ next, news }) => armyMonth(next, news) },
  // The barons' consolidations come before anything that takes the roads as given this month.
  { name: 'baronMergers', run: ({ next, news }) => baronMergersMonth(next, news) },
  { name: 'rivals', run: ({ next, rng, news }) => rivalsMonth(next, rng, news, baronBuys(next)) },
  { name: 'germany', run: ({ next, news }) => germanyMonth(next, news), book: 'Mergers and foreclosures' },
  { name: 'japan', run: ({ next, news }) => japanMonth(next, news), book: 'Mergers and foreclosures' },
  { name: 'interest', run: ({ next, news }) => interestMonth(next, news), book: 'Calls on shares' },
  { name: 'privateAge', run: ({ next, news }) => privateAgeMonth(next, news), book: 'Light railways and shares abroad' },
  { name: 'mineralRoads', run: ({ next, news }) => mineralRoadsMonth(next, news) },
  { name: 'holdings', run: ({ next, news }) => holdingsMonth(next, news), book: 'Holding company shares' },
  { name: 'morgan', run: ({ next, news }) => morganMonth(next, news), book: 'Morgan\'s assessments' },
  { name: 'promoters', run: ({ next, news }) => promotersMonth(next, worldOf(next).scenario, news) },
  { name: 'race', run: ({ next, news }) => raceMonth(next, news) },
  { name: 'rivalTricks', run: ({ next, rng, news }) => rivalTricks(next, rng, news) },
  { name: 'defendLines', run: ({ next, news }) => { if (!next.strategicLedger) defendLines(next, worldOf(next).scenario, news, baronBuys(next)); }, book: 'Mergers and foreclosures' },
  { name: 'prospects', run: ({ next, news }) => prospectsMonth(next, news) },
  { name: 'prices', run: ({ next, rng }) => { movePrices(next, rng); firmsClose(next); } },
  { name: 'splits', run: ({ next, news }) => autoSplits(next, news), book: 'Other business' },
  { name: 'exchange', run: ({ next, news }) => exchangeMonth(next, news), book: 'Coupons and dividends on the Exchange' },
  { name: 'cotton', run: ({ next, news }) => cottonMonth(next, news) },
  { name: 'street', run: ({ next, news }) => streetMonth(next, news), book: 'Short sales' },
  { name: 'schemes', run: ({ next, news }) => schemesMonth(next, news, new Rng((next.rngState ^ 0x2545f491) >>> 0)), book: 'Schemes on the Street' },
  { name: 'speculators', run: ({ next, news }) => speculatorsMonth(next, news) },
  { name: 'bondMarket', run: ({ next, news }) => bondMarketMonth(next, news), book: 'Plungers\' pools' },
  { name: 'claims', run: from('attorney', ({ next, news }) => claimsMonth(next, news)), book: 'Lawyers, judges and claims' },
  { name: 'railShorts', run: ({ next, news }) => { railShortMonth(next, news); firmShortsMonth(next, news); }, book: 'Short sales' },
  {
    name: 'lending',
    run: ({ next, news }) => {
      // Lending draws from a stream of its own, so the rest of the month runs as it would without it.
      const side = new Rng((next.rngState ^ 0x9e3779b9) >>> 0);
      lendingMonth(next, side, news);
      requestsMonth(next, side, news);
    },
    book: 'Interest and repayments on money lent',
  },
  // The houses' blocks of bonds draw from a stream of their own too.
  { name: 'bondBlocks', run: ({ next, news }) => bondBlocksMonth(next, new Rng((next.rngState ^ 0x5bd1e995) >>> 0), news), book: 'Railroad bonds from the banking houses' },
  { name: 'orders', run: from('broker', ({ next, news }) => { runOrders(next, news); lapseOrders(next, news); }), book: 'Orders filled by your broker' },
  { name: 'broker', run: from('broker', ({ next, rng, news }) => brokerMonth(next, news, () => rng.next())), book: 'Your account with a broker' },
  { name: 'margin', run: from('broker', ({ next, news }) => marginMonth(next, news)), book: 'Interest to your broker, and margin calls' },
  { name: 'household', run: ({ next, news }) => meetHousehold(next, news) },
  { name: 'personal', run: ({ next, rng, news }) => personalMonth(next, rng, news), book: 'The household' },
  { name: 'press', run: from('press', ({ next, news }) => pressMonth(next, news)) },
  { name: 'agentJobs', run: ({ next, news }) => agentJobsMonth(next, news), book: 'Your press men and detectives' },
  { name: 'society', run: ({ next, news }) => socialMonth(next, news), book: 'Society' },
  { name: 'closeMeetings', run: ({ next, news }) => closeMeetings(next, news) },
  { name: 'seatDirectors', run: ({ next, news }) => seatDirectors(next, worldOf(next).scenario, news) },
  { name: 'rivalMeetings', run: ({ next, news }) => rivalMeetings(next, worldOf(next).scenario, news), book: 'The boardroom' },
  { name: 'reckoning', run: ({ next, rng, news }) => reckoning(next, rng, news), book: 'Other business' },
  { name: 'association', run: ({ next, news }) => associationMonth(next, news) },
  { name: 'rebates', run: ({ next, rng, news }) => rebatesMonth(next, rng, news) },
  { name: 'freight', run: ({ next, news }) => freightMonth(next, news) },
  {
    name: 'complicity',
    run: ({ next, news }) => {
      // Officers who know of the back-room work draw a stream of their own, so the rest of the month runs as it would without them.
      const side = new Rng((next.rngState ^ 0x5bd1e995) >>> 0);
      const short = (id: string) => worldOf(next).network.railroads.get(id)?.short ?? id;
      complicityMonth(next, side, news, {
        books: booksOut,
        rebates: rebateOut,
        ring: (s) => ringTalk(s),
        judge: judgeOut,
      }, short);
    },
    book: 'Rebates',
  },
  { name: 'legal', run: ({ next, rng, news }) => legalMonth(next, rng, news), book: 'Lawyers, judges and claims' },
  { name: 'life', run: ({ next, news }) => lifeMonth(next, news), book: 'Death duties and portions' },
  { name: 'shell', run: ({ next, rng, news }) => shellMonth(next, rng, news), book: 'Your construction company' },
  {
    name: 'industry',
    run: ({ next, rng, news }) => {
      // A road's use of each contract good this month, at the going price, to settle what it cannot use.
      const used = new Map<string, number>();
      industryMonth(next, worldOf(next), rng, news, (railroad, kind) => {
        const k = `${railroad}|${kind}`;
        if (!used.has(k)) used.set(k, roadUse(next, railroad, kind, 1));
        return used.get(k)!;
      });
      companiesMonth(next, news);
    },
    book: 'Your works',
  },
  { name: 'shipping', run: ({ next, rng, news }) => shippingMonth(next, worldOf(next), rng, news) },
  { name: 'lineOfficers', run: ({ next, news }) => lineOfficersMonth(next, worldOf(next).network, news) },
  { name: 'corpOfficers', run: ({ next, news }) => { corpOfficersMonth(next, news); managersMonth(next, news); }, book: 'Your shipping lines' },
  {
    name: 'resources',
    run: ({ next, news }) => {
      // Prospectors and other men's works draw from a stream of their own, so the rest of the month runs as it would without them.
      const side = new Rng((next.rngState ^ 0x27d4eb2f) >>> 0);
      newSouthMonth(next, news);
      resourcesMonth(next, side, news);
      capitalistsMonth(next, side, news);
    },
  },
  // Other men's companies, once their works have had their month, and then the Exchange's list and the shareholders' meetings.
  { name: 'otherFirms', run: ({ next, news }) => { otherCompaniesMonth(next, news); incorporations(next); }, book: 'Dividends on shares in industry' },
  // The barons go looking for business of their own once they see how everyone's has done.
  { name: 'baronIndustry', run: ({ next, news }) => baronIndustryMonth(next, news) },
  { name: 'firmControl', run: ({ next, news }) => { firmMeetings(next, news); siegesMonth(next, news); listingsMonth(next, news); }, book: 'Shares in industry' },
  // The regions' ledgers of grain, coal and iron. The next month's freight and the commodity pits read them.
  { name: 'regionMarkets', run: ({ next }) => regionMarketsMonth(next) },
  { name: 'wages', run: ({ next }) => wagesMonth(next) },
  { name: 'taxRolls', run: ({ next }) => taxRollsMonth(next) },
  { name: 'budgets', run: ({ next, news }) => budgetsMonth(next, news) },
  { name: 'monopolies', run: ({ next, news }) => monopoliesMonth(next, news) },
  { name: 'blocTimes', run: ({ next }) => blocTimesMonth(next) },
  { name: 'lots', run: ({ next, news }) => lotsMonth(next, news), book: 'Town lots' },
  // What you owe the banker and your backers is reckoned once the month's money is in: dividends, coupons, salaries, the shell's profits.
  { name: 'loan', run: ({ next, news }) => loanMonth(next, news), book: 'Interest to your banker' },
  { name: 'backers', run: ({ next, news }) => backgroundMonth(next, news), book: 'Your backers and your trust' },
  { name: 'houses', run: ({ next, news }) => housesMonth(next, news) },
  { name: 'cycle', run: ({ next, news }) => cycleMonth(next, news) },
  { name: 'chanceHistory', run: ({ next, news }) => chanceHistoryMonth(next, news) },
  { name: 'conditions', run: ({ next, rng, news }) => moveConditions(next, rng, news) },
  { name: 'ruin', run: ({ next, news }) => checkRuin(next, news), book: 'Sold up to meet your debts' },
];

/** A watch on each stage, for timing the month; null in play. */
let stageWatch: ((name: string, ms: number) => void) | null = null;
export function watchStages(watch: ((name: string, ms: number) => void) | null): void {
  stageWatch = watch;
}

/** The month's end: every stage in turn, then the calendar turns over. */
export function endTurn(state: RailGameState): RailGameState {
  // The legacy low-level monthly API/prehistory never starts a daily ledger.
  // The live scheduler has already closed every interval but the final day.
  const clone = structuredClone(state);
  const accrued = clone.operatingAccrual ? accrueOperatingDay(clone) : clone;
  // A direct legacy monthly settlement never starts a daily construction ledger.
  const closed = accrued.constructionAccrual ? accrueConstructionDay(accrued) : { state: accrued, news: [] };
  const next = closed.state;
  const rng = new Rng(next.rngState);
  const news: RailNews[] = closed.news;
  // Each stage of the month books what it did to your cash.
  const book = cashClerk(next);
  const tills = snapTills(next);
  const work: MonthWork = { next, state, rng, news };
  const actualClose = state.clock.phase === 'open' && state.clock.day === daysIn(state.year, state.month);
  let roads: Record<string, RoadClose> = {};
  delete next.monthClose; // a legacy direct settlement cannot reuse stale close data.

  for (const stage of MONTH_STAGES) {
    const before = actualClose && stage.name === 'operate' ? Object.fromEntries(Object.entries(next.companies).map(([id, c]) => [id, c.treasury])) : undefined;
    // Read the ledgers as operate will find them: a merger earlier in the month (a state bill, a union) moves the target's posted cash to the buyer.
    const posted = before && Object.fromEntries(Object.entries(next.operatingAccrual?.roads ?? {}).map(([id, row]) => [id, row.posted]));
    const construction = before && { ...next.constructionAccrual?.roads };
    if (stageWatch) {
      const t = performance.now();
      stage.run(work);
      stageWatch(stage.name, performance.now() - t);
    } else stage.run(work);
    if (before) roads = captureOperatingClose(next, state, before, posted!, construction!);
    if (stage.book) book(stage.book);
  }
  // The daily bills were paid earlier; the monthly builder did not repeat them.
  delete next.constructionAccrual;
  delete next.clock.construction;
  delete next.strategicLedger;
  delete next.clock.strategy;
  const closing = state.clock.events ? lastDate(state) : undefined;
  const closingCount = news.length;
  if (next.finished) {
    // Ruined this month: the game ends where it stands.
  } else if (next.shot || next.died || lastMonth(next)) {
    next.finished = true;
  } else {
    advance(next);
    if (closing) news.splice(0, closingCount, ...datedNews(news.slice(0, closingCount), closing, dateAt(next), 'settlement'));
    growCities(next, news);
    if (next.month === 1) promotePlaces(next, news);
    { const at = news.length; const portrait=reporterPortrait(next,'wire'); newsEdgeMonth(next, news); sentBy(news, at, 'wire',portrait); }
    news.unshift(...seasonNews(next.month, next), ...harvestNews(next), ...shockNews(next), ...priceNews(next), ...earningsNews(next));
    openMeetings(next, news);
    callBoards(next, news);
    watchTills(next, tills, state.month, news);
    watchWages(next, news);
    if (next.month === 1) {
      if (next.priceDrift !== undefined) {
        // The year's prices pass on to wages, iron and coal, and to the tariffs, which competition wears down besides.
        const k = yearlyPriceChange(next, nationOf(next.scenarioId));
        next.priceDrift = Math.round(next.priceDrift * k * 100000) / 100000;
        next.costLevel *= k;
        for (const c of Object.values(next.companies)) c.rateIndex *= k * RATE_SQUEEZE;
      } else {
        for (const c of Object.values(next.companies)) c.rateIndex *= YEARLY_RATE_DRIFT;
        next.costLevel *= YEARLY_COST_DRIFT;
      }
    }
  }
  milestoneNews(next, news);
  logRoads(next, state.year, state.month, state.news);
  next.archive.unshift({ year: state.year, month: state.month, items: state.news });
  if (next.archive.length > 36) next.archive.length = 36;
  if (closing) {
    // On a terminal month, the final settlement is visible on its final day.
    const arrival = next.finished ? closing : dateAt(next);
    next.news = datedNews(news, arrival, arrival, next.finished ? 'settlement' : 'opening');
  } else next.news = stampDays(news, next.year, next.month, next.seed);
  book('Other business');
  next.worthHistory.push(railNetWorth(next));
  keepWorthSnap(next, roadNames(next));
  keepWorld(next, state.year * 12 + state.month - 1);
  if (state.month === 12) {
    if (next.carriage) closeCarriageYear(next.carriage, state.year, (road) => next.companies[road]?.results);
    keepYearPage(next, state.year, roadNames(next));
  }
  // Your manager reads the books once they are all closed. His word goes with the rest of the month's.
  if (next.agents?.manager || next.managerBook) {
    const word: RailNews[] = [];
    managerMonth(next, word);
    sentBy(word, 0, 'manager', reporterPortrait(next, 'manager'));
    next.news.push(...(closing && !next.finished ? datedNews(word, dateAt(next), dateAt(next), 'manager') : stampDays(word, next.year, next.month, next.seed)));
  }
  next.rngState = rng.state;
  if (actualClose) publishClose(state, next, roads);
  return next;
}
