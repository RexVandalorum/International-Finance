import { snapTills, watchTills, type ReceiverWarning } from './receiverWatch';
import type { IllicitMonth } from './illicit';
import { BRIEFS, corpBoardHire, railBoardHire, type Brief } from './boardHire';
import { actionCashLabel, cashClerk, keepWorthSnap, noteCash, type CashMonth, type WorthSnap } from './worthBook';
import { newsEdgeMonth } from './newsEdge';
import { contractSplit, noteStock } from './contractPaper';
import { claimProblem, claimsMonth, decideClaim, type Claim, type ClaimChoice } from './claims';
import { logRoads, type RoadLogEntry } from './roadLog';
import { bogusProblem, joinPool, joinProblem, poolStakes, speculatorsMonth, tradeBogus, type BogusCompany, type Speculator } from './speculators';
import { bondMarketMonth } from './bondMarket';
import { callCorner, cornerProblem, endScheme, schemeProblem, schemesMonth, startScheme, type Scheme, type SchemeKind, type SchemeMarket } from './schemes';
import { agentProblem, agentsMonth, hireAgent, type AgentKind, type Agents } from './agents';
import { agentJobsMonth, giveJob, jobProblem, type AgentAfter, type AgentJob, type JobId } from './agentJobs';
import { officersMonth } from './officers';
import { lend, lendingMonth, lendProblem, loansOutWorth, requestsMonth, type LoanOut, type LoanRequest } from './lending';
import { coverRailShort, railCoverProblem, railShortDividend, railShortMonth, railShortProblem, railShortsWorth, sellRailShort, type RailShort } from './railShort';
import { capitaliseAtStart, scripHalf } from './scrip';
import { pressBoost, pressMonth, runStory, storyProblem, type Press, type Story } from './press';
import { endRebate, makeRebate, rebateDeals, rebateOut, rebateProblem, rebatesMonth, recordRebates, type RebateOffer, type RebatesState } from './rebates';
import { coverProblem, coverShortfall, meetHousehold, type Shortfall, checkRuin } from './shortfall';
import { socialMonth } from './social';
import { CALENDAR_FIRST, CALENDAR_LAST, CLIMATES, eraScale, type Sandbox } from './sandbox';
import { backersCapital, backgroundMonth, backgroundOf, buyOut, buyOutProblem, tradeEdge, type Backers } from './backgrounds';
import { cycleMonth, grainTrade, type Cycle } from './cycle';
import { adjournBoard, autoSplits, boardOpen, callBoards, closeMeetings, electBoard, voteProblem, openMeetings, delegateBoard, inDisgrace, motionDone, motionProblem, putMotion, runSlate, seatDirectors, slateProblem, type Motion } from './board';
import { loanMonth, loanProblem, repayLoan, takeLoan } from './loans';
import { difficultyOf, type Difficulty } from './difficulty';
import { milestoneNews } from './ending';
import { spinOff, spinOffProblem } from './spinoff';
import { coverProblem as shortCoverProblem, coverShort, sellShort, shortProblem, streetMonth } from './street';
import { extrasShock, foundedPrice, prospectsMonth, PROSPECT_NOISE, runRateEarnings, stallShock, thin, THIN_FLOAT } from './prospects';
import { buyIn, buyInProblem, MAX_RESERVE, reservedShares, resaleProblem, resell } from './treasuryStock';
import { flee, fleeProblem, buyItem, charityProblem, giveCharity, itemProblem, marryProblem, propose, MOVE_COST, personalMonth, possessionsValue, sellItem, type ItemId, type Match, type Personal } from './personal';
import { fortuneScale, roundFortune } from './fortune';
import { answerOffer, baronMergersMonth, offerProblem, type MergerOffer } from './baronMergers';
import { directorLoanProblem, directorLoansMonth, directorLoansOwed, directorRepaid, isDirectorLoan, lendToRoad } from './directorLoans';
import { borrowPrivately, lendersMonth, privateLoanProblem, privateOffers } from './lenders';
import { applyPlayer, type NewGameOptions, type PlayerProfile } from './player';
import { bondTrait, buildCostTrait, premiumTrait, runningTrait } from './traits';
import { Rng } from '../rng';
import {
  BOARD, canCanvass, canStand, canTakeControl, canvassCost, conditionCost, controllerName, defendLines,
  PLAYER, publicShares, STAND_COST, type Maintenance,
} from './control';
import {
  BOND_COMMISSION, bondOffer, buildPace, CHARTER_COST, CONTRACTOR_STOCK_PRICE, COST_PER_MILE, HILL_FACTOR, contractorById, DEFAULT_SPEC, QUALITY, stopLevel, specProblem, CONTRACTOR_CREDIT, CHARTER_MONTHS, FLOATING_RATE, MAX_STOCK_ISSUE,
  MIN_FOUNDING_CAPITAL, MIN_OWNERSHIP, RECEIVERSHIP_LIMIT, RECEIVERSHIP_MONTHS, REORGANISATION_RATE, STOCK_ISSUE_DISCOUNT, survey,
  SHELL_MARKUPS, surveyProblem, surveySpur, spurProblem, STEEL_YEAR, upgradeCost, payMix, termsFactor, termsProblem, type BondOffer, type BuildSpec, type ContractTerms, type PayMix, type Project, type Upgrade,
} from './building';
import { buildNetwork, doubleTrackMiles, routeMiles, type Network } from './network';
import { rivalMeetings, rivalsMonth, type Pool, type Raid } from './rivals';
import { laborMonth, laborPolicyProblem, setLaborPolicy, type BenefitId, type CraftGroup, type Discipline, type Hours, type LaborPolicy, type UnionPolicy } from './labor';
import { blockProblem, bondBlocksMonth, buyBlock, type BondBlock } from './bondBlocks';
import { beyondSaving, bidProblem, bondsWorth, bondTradeProblem, foreclosureSale, frozenWorks, resumeWorks, windUp, milkProblem, passCoupon, passCouponProblem, placeBid, setMilking, writeDownBonds, tradeBonds, wreckingMonth, type BondHolding, type ForeclosureSale } from './wrecking';
import { applyDarkArt, booksOut, judgeOut, COOK_FACTOR, notorietyPremium, reckoning, rivalTricks, type DarkArt } from './darkArts';
import { accidents, strikeEffect, timeline } from './events';
import { aidFor, applyPolitics, CONGRESS, LEGISLATURES, newLegislatures, politicsMonth, rateCap, TARIFF_FACTOR, type Legislature, type Tariff } from './politics';
import {
  candidates, constructionFactor, executivesMonth, leverValueOk, workforceMonth, refreshSelf, setLeverValue, takePost, takePostProblem, overrule, POST_LABEL, POST_LEVERS, POSTS, runningCostFactor, safetyUpkeep, serviceFactor, stepCondition, upkeepFactor, wageCostFactor, SEVERANCE, treasurerDiscount,
  type Executive, type Lever, type Post, type RollingStock, type Safety,
} from './executives';
import {
  ALLOTS, CONGRESS_COST, congressProblem, ownShare, shellPortfolioWorth, shellActive, shellCandidates, shellCost, shellDividend, shellSell, shellSellProblem, strikesOf, shellMonth, shellProblem, takeMarginOn, ROLE_LABEL, SHELL_ROLES,
  type Shell, type ShellRole,
  ringTalk,
} from './shell';
import { BOND_INTEREST, operateMonth, roadDelay, segmentLoad, type CarriedFlow, type MonthResult, type RevenueSource } from './operations';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { railwayMania1844 } from './scenarios/railwayMania1844';
import { indiana1840 } from './scenarios/indiana1840';
import { type AidTally, type Pledge } from './pledges';
import { indianaMonth, type IndianaState } from './indiana';
import { pacificRace1864 } from './scenarios/pacificRace1864';
import { raceMonth, type RaceState } from './race';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { consolidationsMonth, setStayOut } from './consolidation';
import { backRace, campaign, CAMPAIGN_TIERS, campaignProblem, electionsMonth, raceProblem, type Officeholders, type Race } from './elections';
import { AID_PAID, AID_PER_PERSON, DEPOT_COST, feederMiles, GRASPING_COST, hamletsOn, pointMiles, TRADE_LOCAL, townByName, townPopulation, townsBetween, townsOnRoute, villagesNear, type Town } from './towns';
import { orderWork, rivalWorks, workProblem, worksBoost, worksCostFactor, worksMonth, yardCare, type Facility, type WorkKind, type WorkOrder } from './works';
import { federalBondDiscount, federalCostFactor, federalMonth, federalMove, federalProblem, MOVES, type BillId, type FederalMove, type FederalState } from './federal';
import { gainsMonth, rightOfWayFactor, type GainKind } from './lobbying';
import { opinionMonth } from './opinion';
import { officeMonth, run, runProblem, type Candidacy, type Office, type OfficeKind } from './office';
import { bossesMonth, dropBoss, retainBoss, retainProblem, type BossState } from './bosses';
import { favoursMonth, grantFavour, grantProblem, refuseFavour, type Favours } from './favours';
import { leaseDividend, leaseProblem, leasesMonth, signLease, surrenderLease, surrenderProblem, type Lease } from './leases';
import { askConsent, consentPending, introduceBill, introduceProblem, stateBillsMonth, stateLawCostFactor, stateMove, stateMoveProblem, type RoadLaw, type StateBillId, type StateBills, type StateLawId } from './stateBills';
import { budgetMonthly, BUDGETS, bodies, LOBBY_SPEND_MAX, tierAt, isTarget, LOBBYISTS, lobbyistMonth, placeProject, PRESETS, projectProblem, setPreset, type BudgetTier, type LobbyistId, type LobbyPreset, type ProjectOrder } from './lobbyist';
import { legalMonth, payJudgment, payProblem, quash, quashProblem, refuseJudgment, type LegalState } from './legal';
import { adviceMonth } from './advice';
import { askFor, deferAsk, fundAsk, worksOfficerMonth, type WorkAsk } from './worksOfficer';
import { marginBuy, marginLoan, marginMonth, repayFromSale, repayMargin } from './margin';
import { chartersNeeded, grantCharters, judgesMonth, officialProblem, voteCharter, workOfficial, type OfficialMove } from './charters';
import { bankById, bankOffer, BANKS, RETIRE_PREMIUM, retireBonds, retireProblem, type BankOffer, type BondIssue } from './banks';
import { FREIGHTS, planFlows, routesStillGood, waterOpen, type Flow, type Rates, type RouteBook } from './traffic';
import type { Freight, Gauge, Railroad, RailScenario, Segment } from './types';
import { takeOvers } from './types';
import { orderRegauge, regaugeMonth, regaugeProblem, type Regauge } from './gauge';
import { bridgeAskFor, bridgesMonth, crossingProblem, crossingService, deferCrossing, orderCrossing, recordCrossings, type BridgeAsk, type BridgeType, type BridgeWork, type Crossing } from './bridges';
import { brokerMonth, brokerWorth, BROKERS, closeBroker, deposit, depositProblem, hireBroker, hireBrokerProblem, setBrokerProblem, withdraw, withdrawProblem, type BrokerAccount, type BrokerId } from './broker';
import { absorb, mergerProblem, mixOf, type MergerMix, type MergerPayment } from './merger';
import { promotersMonth } from './promoters';
import { cancelOrder, lapseOrders, orderProblem, placeOrder, runOrders, trimSellOrders, type StandingOrder } from './orders';
import { assetProblem, exchangeMonth, exchangeWeek, exchangeWorth, RAIL_WEEK_PULL, tradeAsset, type Exchange } from './exchange';
import { cur, setCurrency } from './money';
import { growCities, initGrowth, tradeMix, trafficGrowth, type CityGrowthState } from './growth';
import { publicFinds, resourcesMonth, survey as surveyTown, type Find } from './resources';
import { buyOut as buyRivalWorks, capitalistsMonth, rivalShipments, type RivalWorks } from './capitalists';
import { buyLots, lotsMonth, lotsWorth, sellLots, type LotHolding } from './townLots';
import { promotedCities, promotePlaces, type PromotedTown } from './promotion';
import { eraOf, isMania, marketOf, setEra } from './era';
import { complicityMonth } from './complicity';
import { corpOfficersMonth, fireCorp, hireCorp, type CorpKind, type CorpPost } from './corpOfficers';
import { expandWorks, foundWorks, industriesWorth, industryMonth, industryShipments, sellProblem, sellWorks, setLevers, type HoursRule, type OutputLevel, type SafetyRule, type ShippingRule, type SupplyRule, type UnionStance, type WageLevel, type Works, type WorksKind } from './industry';
import { foundLine, issueLineBonds, orderVessel, payIn, retireLineBonds, sellLine, sellLineProblem, sellVessel, setCalls, setLineLevers, shippingMonth, shippingWorth, type LineKind, type LineLevers, type ShippingLine, type VesselClass } from './shipping';
import { breakContract, issueWorksBonds, retireWorksBonds, roadUse, signContract } from './worksFinance';
import {
  appealFactor, asBudget, behind, budgetCost, capacityFactor, dilapidation, engineRange, EQUIPMENT_PARTS, FACILITIES_PARTS, fuelFactor, newTech, newThisYear, PART_LABEL,
  railFrontier, railRating, startingTech, stepPart, TECH_PARTS, type Budget, type Tech,
} from './technology';

// The railroad empire game loop: a month of operations on every line, then
// half-yearly accounts and dividends, then share prices. Pure and
// deterministic: the RNG state lives in the game.

export const PAR = 100;
export const COMMISSION = 0.005;
/** Price impact of a trade: buying a tenth of the float moves the price about 5%. */
export const MARKET_IMPACT = 0.5;
/** Share of the stock that trades; the rest sits with long-term holders. */
export const FLOAT_SHARE = 0.4;
/** Share of net earnings paid out as dividends. */
export const PAYOUT = 0.75;
/** Earnings before interest, as a multiple of the interest, under which a board passes its dividend. */
export const THIN_COVER = 1.75;
/** Under this it pays half. */
export const SLIM_COVER = 2.5;
/** In a panic or a slump boards want this much more cover before they pay. */
export const HARD_TIMES_COVER = 0.5;
/** What the market takes off a share that pays no dividend. */
export const NO_DIVIDEND_DISCOUNT = 0.75;
/** What investors want to earn on a railroad share: price is about EPS / this, plus a speculative premium. */
export const EARNINGS_YIELD = 0.1;
export const SPECULATIVE_PREMIUM = 12;
/** Months of results kept for each company. */
const HISTORY = 36;
/** Each January, competition and cheaper working wear rates down and costs fall with postwar prices. */
export const YEARLY_RATE_DRIFT = 0.97;

/** The tariff a line charges in normal times, after the yearly drift, as a rate index. */
export function standardRate(state: RailGameState, id: string): number {
  const rr = worldOf(state).network.railroads.get(id);
  const years = state.year - worldOf(state).scenario.startYear;
  return (rr?.rateIndex ?? 1) * Math.pow(YEARLY_RATE_DRIFT, Math.max(0, years));
}
export const YEARLY_COST_DRIFT = 0.978;

const SCENARIOS: Record<string, RailScenario> = { [trunkLines1865.id]: trunkLines1865, [railwayMania1844.id]: railwayMania1844, [nyCentral1853.id]: nyCentral1853, [pacificRace1864.id]: pacificRace1864, [indiana1840.id]: indiana1840 };

export function getRailScenario(id: string): RailScenario {
  const s = SCENARIOS[id];
  if (!s) throw new Error(`Unknown scenario ${id}`);
  enterScenario(id);
  return s;
}

/** All the scenarios that can be played. */
export const RAIL_SCENARIOS: RailScenario[] = Object.values(SCENARIOS);

/**
 * Whatever game or map is in hand writes its own money and has its own
 * country: set the tables for this scenario. Cheap when they are set already.
 */
export function enterScenario(id: string): void {
  const s = SCENARIOS[id];
  if (!s) return;
  setCurrency(s.currency);
  setEra(id);
}

/** A stretch of new track, laid during the game. */
export interface BuiltSegment {
  railroad: string;
  from: string;
  to: string;
  miles: number;
  double?: boolean;
  rail?: 'iron' | 'steel';
  towns?: boolean;
  stops?: string[];
  via?: [number, number][];
  /** When it opened, as a year with the month as a fraction. */
  opened?: number;
  hamlets?: number;
  junction?: Segment['junction'];
}

export interface TrackUpgrade {
  railroad: string;
  from: string;
  to: string;
  double?: boolean;
  rail?: 'steel';
  /** A village stop added to a line the scenario began with, and when its depot opened. */
  stop?: string;
  opened?: number;
}

/** What the world looks like now: the scenario plus companies founded and track laid since. */
export interface World {
  scenario: RailScenario;
  network: Network;
  flows: Flow[];
}

// The network and its traffic flows change only when a company is founded or
// a line opens, so they are worked out once for each shape of the network and
// kept out of the save. Flows name railroads by id, so a new company with no
// track yet shares the flows of the network it joins.
const worlds = new Map<string, World>();
/** Flows for each shape of the track, with the routes behind them and the track they were found on. */
interface FlowPlan {
  flows: Flow[];
  book: RouteBook;
  base: string;
  built: BuiltSegment[];
  /** Towns grown from villages when it was planned. */
  promoted: string[];
}
const flowCache = new Map<string, FlowPlan>();
const remember = <T,>(m: Map<string, T>, k: string, v: T) => {
  if (m.size >= 8) m.delete(m.keys().next().value!);
  m.set(k, v);
};

export function worldOf(state: { scenarioId: string; finds?: Find[]; promoted?: PromotedTown[]; cut?: Record<string, string[]>; founded?: Railroad[]; built?: BuiltSegment[]; upgrades?: TrackUpgrade[]; merged?: Record<string, string>; gauges?: Record<string, Gauge>; renamed?: Record<string, { name: string; short: string }>; sandbox?: Sandbox; wound?: string[] }): World {
  enterScenario(state.scenarioId);
  const founded = state.founded ?? [];
  const closed = state.wound?.length ? [...(state.sandbox?.closed ?? []), ...state.wound] : state.sandbox?.closed ?? [];
  const absent = state.sandbox?.absent ?? [];
  const shift = state.sandbox?.shift ?? 0;
  const sandKey = closed.length || absent.length || shift ? `|sb:${shift}:${closed.join(',')}:${absent.join(',')}` : '';
  const built = state.built ?? [];
  const upgrades = state.upgrades ?? [];
  const merged = state.merged ?? {};
  const gauges = state.gauges ?? {};
  const renamed = state.renamed ?? {};
  const cut = state.cut ?? {};
  const cutKey = Object.keys(cut).length ? `|cut:${Object.entries(cut).map(([k, v]) => `${k}:${v.join('/')}`).join(',')}` : '';
  const pair = (s: Segment) => (s.from < s.to ? `${s.from}~${s.to}` : `${s.to}~${s.from}`);
  // Track spun off to another company is cut from the line it came with.
  const kept = (x: Railroad) => (cut[x.id]?.length ? x.segments.filter((s) => !cut[x.id]!.includes(pair(s))) : x.segments);
  const shapeKey = `${Object.entries(merged).map(([k, v]) => `${k}>${v}`).join(',')}|${Object.entries(gauges).map(([k, v]) => `${k}=${v}`).join(',')}${Object.keys(renamed).length ? `|${Object.entries(renamed).map(([k, v]) => `${k}:${v.name}`).join(',')}` : ''}${sandKey}${cutKey}`;
  const promoted = state.promoted ?? [];
  const trackKey = `${state.scenarioId}|${shapeKey}${promoted.length ? `|v:${promoted.map((p) => p.id).join(',')}` : ''}|${built.map((b) => `${b.railroad}:${b.from}-${b.to}${b.stops?.length ? `/${b.stops.join('/')}` : ''}`).join(',')}`;
  // Strikes the country knows of mark their towns for what they are now.
  const struck = publicFinds(state);
  const key = `${trackKey}|${founded.map((r) => `${r.id}:${r.name}`).join(',')}|${upgrades.map((u) => `${u.railroad}:${u.from}-${u.to}:${u.double ? 'd' : ''}${u.rail ?? ''}${u.stop ? `@${u.stop}` : ''}`).join(',')}${struck.length ? `|f:${struck.map((f) => `${f.city}=${f.industry}`).join(',')}` : ''}`;
  let world = worlds.get(key);
  if (!world) {
    const base = getRailScenario(state.scenarioId);
    const all = [...base.railroads, ...founded];
    const railroads = all.filter((rr) => !merged[rr.id] && !closed.includes(rr.id)).map((rr0) => {
      const rr = renamed[rr0.id] ? { ...rr0, ...renamed[rr0.id]! } : rr0;
      const extra = built.filter((b) => b.railroad === rr.id);
      const ups = upgrades.filter((u) => u.railroad === rr.id);
      const bought = all.filter((x) => merged[x.id] === rr.id).flatMap(kept);
      const own = kept(rr0);
      const gauge = gauges[rr.id] ?? rr.gauge;
      if (!extra.length && !ups.length && !bought.length && gauge === rr.gauge && own === rr0.segments) return rr;
      const segments = oneLinePerPair([...own, ...bought, ...extra.map(({ railroad: _, ...seg }) => seg)]).map((seg) => {
        const mine = ups.filter((u) => (u.from === seg.from && u.to === seg.to) || (u.from === seg.to && u.to === seg.from));
        if (!mine.length) return seg;
        const added = mine.flatMap((u) => (u.stop && !seg.stops?.includes(u.stop) ? [u.stop] : []));
        return { ...seg, ...(mine.some((u) => u.double) ? { double: true } : {}), ...(mine.some((u) => u.rail) ? { rail: 'steel' as const } : {}), ...(added.length ? { stops: [...(seg.stops ?? []), ...added] } : {}) };
      });
      return { ...rr, gauge, segments };
    });
    // A sandbox may leave barons out and move the calendar: the men who remain come and go as many years later.
    const barons = absent.length || shift
      ? base.barons.filter((b) => !absent.includes(b.id)).map((b) => (shift ? {
        ...b, born: b.born + shift,
        ...(b.arrives ? { arrives: b.arrives + shift } : {}), ...(b.leaves ? { leaves: b.leaves + shift } : {}),
        ...(b.takesOver ? { takesOver: takeOvers(b).map((t) => ({ ...t, year: t.year + shift })) } : {}),
      } : b))
      : base.barons;
    const struckAt = new Map(struck.map((f) => [f.city, f.industry]));
    const cities0 = promoted.length ? [...base.cities, ...promotedCities(promoted)] : base.cities;
    const cities = struckAt.size ? cities0.map((c) => (struckAt.has(c.id) && !c.industry ? { ...c, industry: struckAt.get(c.id)! } : c)) : cities0;
    const scenario = founded.length || built.length || upgrades.length || promoted.length || struck.length || shapeKey !== '|' ? { ...base, railroads, barons, ...(cities !== base.cities ? { cities } : {}), ...(shift ? { startYear: base.startYear + shift, endYear: base.endYear + shift } : {}) } : base;
    const network = buildNetwork(scenario);
    let plan = flowCache.get(trackKey);
    if (!plan) {
      // New track only adds to the map: start from the routes of the last shape it grew from.
      const base = `${state.scenarioId}|${shapeKey}`;
      const sameKey = (a: BuiltSegment, b: BuiltSegment) => a.railroad === b.railroad && a.from === b.from && a.to === b.to;
      // A village grown into a town only adds a place: the routes already found between the others still hold.
      const ids = promoted.map((p) => p.id);
      const grewFrom = (p: FlowPlan) => p.promoted.length <= ids.length && p.promoted.every((id, i) => id === ids[i]);
      const growth = (p: FlowPlan) => p.built.length + p.promoted.length;
      let older: FlowPlan | undefined;
      for (const p of flowCache.values()) {
        if (p.base === base && grewFrom(p) && p.built.length <= built.length && growth(p) < built.length + ids.length && p.built.every((b, i) => sameKey(b, built[i]!)) && (!older || growth(p) > growth(older))) older = p;
      }
      const known = older ? routesStillGood(older.book, network, built.slice(older.built.length).flatMap((b) => b.junction ? b.junction.on.map((end, i) => ({ from: end, to: b.to, miles: b.miles + b.junction!.along[i]! })) : [b])) : undefined;
      const { flows, book } = planFlows(network, known);
      plan = { flows, book, base, built, promoted: ids };
      remember(flowCache, trackKey, plan);
    }
    const flows = plan.flows;
    world = { scenario, network, flows };
    remember(worlds, key, world);
  }
  return world;
}

/**
 * A road that buys another with track between the same two cities keeps one
 * line there. The shorter is kept, and the second road's rails work as its
 * second track.
 */
export function oneLinePerPair(segments: Segment[]): Segment[] {
  const at = new Map<string, number>();
  const out: Segment[] = [];
  for (const seg of segments) {
    const k = seg.from < seg.to ? `${seg.from}~${seg.to}` : `${seg.to}~${seg.from}`;
    const i = at.get(k);
    if (i === undefined) {
      at.set(k, out.length);
      out.push(seg);
      continue;
    }
    const old = out[i]!;
    const { rail: _, ...keep } = seg.miles < old.miles ? seg : old;
    // Steel only where both roads had laid it; otherwise the iron sets the pace.
    out[i] = { ...keep, double: true, ...(old.rail === 'steel' && seg.rail === 'steel' ? { rail: 'steel' as const } : {}) };
  }
  return out;
}

/** The network as the scenario starts. */
export function networkFor(scenarioId: string): World {
  return worldOf({ scenarioId });
}

export interface HalfYearAccount {
  year: number;
  half: 1 | 2;
  gross: number;
  expenses: number;
  interest: number;
  net: number;
  earningsPerShare: number;
  /** Dividend declared for the half, dollars a share. */
  dividend: number;
}

export interface CompanyState {
  /** Shares outstanding: those in the road's own treasury are not counted. */
  shares: number;
  /** The road's own shares, bought back and held in its treasury: no vote, no dividend. */
  treasuryStock?: number;
  /** Shares each original share has become through splits: 2 after one two-for-one, 4 after two. */
  split?: number;
  /** The extra demand a split draws in: new small buyers, coming in over some months and then done. */
  splitBuzz?: number;
  price: number;
  priceHistory: number[];
  /** Current dividend rate, dollars a share a year. */
  dividend: number;
  results: MonthResult[];
  accounts: HalfYearAccount[];
  rateIndex: number;
  topFlows: CarriedFlow[];
  /** Who holds the chair: 'player', a baron's id, or 'board'. */
  controller: string;
  /** Blocks held by barons and sitting boards, in shares. */
  stakes: Record<string, number>;
  /** State of the track and equipment, 0 worn out to 1 first class. */
  condition: number;
  /** The condition a month ago, for the engineer to see how fast it wears. Player roads only. */
  conditionWas?: number;
  maintenance: Maintenance;
  /** Share of net earnings paid as dividends. */
  payout: number;
  /** Month of the annual meeting, 1 to 12. */
  meetingMonth: number;
  /** You have a slate of directors standing at the next meeting. */
  challenge: boolean;
  /** You have canvassed the shareholders for the next meeting. */
  canvassed: boolean;
  /** Loyalty the shareholders hold back from your board over self-dealing; fades month by month. */
  disaffection?: number;
  /** A baron whose agents have canvassed the shareholders for this year's meeting. */
  rivalCanvass?: string;
  /** What your own firms have taken out of the road (milking, ring margins, rebates to your works), as the shareholders reckon it; fades at each meeting. */
  looted?: number;
  /** The baron has started buying to fend you off. */
  defending?: boolean;
  /** Cash in hand; below zero it is floating debt, borrowed short at a stiff rate. */
  treasury: number;
  /** Leased to another road, which runs the line and pays a fixed rental. */
  lease?: Lease;
  /** Bonded debt outstanding, in dollars. */
  bonds: number;
  /** Interest on the bonds, dollars a year. */
  bondInterest: number;
  /** Construction bonds sold against lines still being built. */
  constructionBonds: number;
  /** Bonds sold through a banking house, with their maturities and sinking funds. */
  issues?: BondIssue[];
  /** Spent on new track since 1865. */
  invested: number;
  /** Months left in the hands of a receiver; 0 when the company is solvent. */
  receivership: number;
  /** The Street has been told this road is borrowing to meet its coupons. */
  distress?: boolean;
  /** New shares given to contractors in the year now counting, against what they will take. */
  paperShares?: { since: number; base: number; issued: number };
  /** A company you founded during the game. */
  founded?: boolean;
  /** Months since a founded road's first line opened; missing while it has none. */
  openMonths?: number;
  /** Interest and charges of building carried to the cost of a founded road before its line opens. */
  carried?: number;
  /** The market's humour when a founded road's stock was floated at par: its price before it opens moves against this. */
  floated?: number;
  /** The Street's doubts about an unopened road after a shock, 0 to MAX_DOUBT; fades month by month. */
  doubt?: number;
  /** The road's stock has taken this panic's fall already. */
  panicked?: boolean;
  /** Rival projects over the same ground the Street has already marked the stock down for. */
  rivals?: string[];
  /** Months its rates have been well below the standard tariff. */
  warMonths?: number;
  /** Months a baron who started a rate war will hold the cut. */
  warHold?: number;
  /** Months left with earnings overstated in the published accounts. */
  cooked?: number;
  /** Wages against the going rate. */
  wages?: 'standard' | 'cut';
  /** Cars and engines on hand. Normal when missing. */
  stock?: RollingStock;
  /** Brakes and signals. Standard when missing. */
  safety?: Safety;
  /** Executives you have hired, by post. */
  execs?: Partial<Record<Post, Executive>>;
  /** Levers you have taken back from the executive who holds them. */
  overrides?: Lever[];
  /** Months left of a strike that stops the trains. */
  strike?: number;
  /** Wages against the going rate, -0.2 to 0.2 in steps of 0.05. */
  wageLevel?: number;
  /** Upkeep against what holds the road as it is, -0.5 to 0.5 in steps of 0.1. Missing: the old policy in maintenance. */
  upkeepLevel?: number;
  /** Safety budget against the usual, while a chief engineer sets it. */
  safetyLevel?: number;
  /** The engines, cars and shops the road runs, rated 1 (the plant of 1830) to 5. Filled in at the first month when missing. */
  tech?: Tech;
  /** What the superintendent spends on engines and cars, 0 (patch up) to 3 (the latest). 1 when missing. */
  equipment?: number;
  /** What the chief engineer spends on shops, stations and yards, 0 to 3. 1 when missing. */
  facilities?: number;
  /** The works budget, 0 (ask before each one) to 3 (12% of gross). 1 when missing. */
  worksBudget?: number;
  /** Works the officer let on his own budget, and when, over the last year. */
  worksOrdered?: { turn: number; cost: number }[];
  /** Working conditions, -2 (slave driver) to 2 (hero of the working man). */
  conditions?: number;
  /** How the men feel about the road, 0 to 1. */
  morale?: number;
  /** Each group's pay against the general wage scale, where you have set it. */
  payScale?: Partial<Record<CraftGroup, number>>;
  /** The working day: 0 until the work is done, 1 twelve hours, 2 ten. Twelve when missing. */
  hours?: Hours;
  /** How the men are disciplined. Suspension when missing. */
  discipline?: Discipline;
  /** The benefits the road gives its men. */
  benefits?: BenefitId[];
  /** How the road deals with the brotherhoods. Left alone when missing. */
  unions?: UnionPolicy;
  /** The dividend as a yearly rate on par, declared by halves. Missing: a share of earnings, as payout says. */
  parRate?: number;
  /** What the president spends drumming up business: 0 none to 3 lavish. */
  business?: number;
  /** Whether the president canvasses the towns for aid bonds. On when missing. */
  aid?: boolean;
  /** The legal budget: -1 lean, 0 the usual, 1 ample. */
  legal?: number;
  /** Months running with the treasury in the red. */
  redMonths?: number;
  /** Seats your men hold on the board, of BOARD_SEATS. */
  directors?: number;
  /** Motions you have put to this year's board meeting. */
  motions?: { year: number; done: string[] };
  /** The year the road repudiated its bonds: no house will touch it for years after. */
  repudiated?: number;
  /** A court order barring someone's shares from voting or buying. */
  injunction?: { against: string; months: number; byPlayer?: boolean };
  /** You cut the road's corruptible officers in on the back-room work: see complicity. */
  officerCut?: boolean;
  /** You could not pay their cut last month. */
  cutUnpaid?: boolean;
  /** The last year the management printed shares against you. */
  printedYear?: number;
  /** A supply company of yours is skimming the road's receipts. */
  milking?: boolean;
  /** What the skimming has taken so far and not yet been found out. */
  milked?: number;
  /** A foreclosure sale the court has ordered for the end of the receivership. */
  sale?: ForeclosureSale;
  /** The treasury's gain or loss in each of the last few months you ran the road, before bonds sold and dividends. */
  cashFlow?: number[];
}

/** One of your own trades. */
export interface Deal {
  year: number;
  month: number;
  side: 'buy' | 'sell';
  /** A railroad's id, or an instrument's on the Exchange. */
  id: string;
  /** Shares, or lots on the Exchange. */
  qty: number;
  /** Dollars paid or received. */
  amount: number;
  exchange?: boolean;
  margin?: boolean;
  /** A short sale, or the buying back of one. */
  short?: boolean;
  /** A stake put into a plunger's pool (a buy) or what it paid back (a sell): the pool's name, as the record prints it. */
  pool?: string;
}

/** What you paid for the railroad shares you hold: the shares bought and their cost, for the average price. */
export interface ShareBasis {
  shares: number;
  cost: number;
}

/** Keep a trade in your ledger, and the price paid for railroad shares. Mutates the state. */
export function recordDeal(state: RailGameState, d: Omit<Deal, 'year' | 'month'>): void {
  const ledger = (state.ledger ??= []);
  ledger.push({ year: state.year, month: state.month, ...d });
  if (ledger.length > 300) ledger.splice(0, ledger.length - 300);
  if (d.exchange || d.short || !state.companies[d.id] || d.qty <= 0) return;
  const basis = (state.shareBasis ??= {});
  const b = basis[d.id] ?? { shares: 0, cost: 0 };
  if (d.side === 'sell') keepIncomeOnSale(state, d.id, d.qty, b.shares);
  if (d.side === 'buy') basis[d.id] = { shares: b.shares + d.qty, cost: b.cost + d.amount };
  else if (b.shares > 0) {
    const left = b.shares - d.qty;
    if (left <= 0) delete basis[d.id];
    else basis[d.id] = { shares: left, cost: (b.cost * left) / b.shares };
  }
}

/**
 * Every share of a road becomes k shares (a split, a stock dividend, scrip):
 * your ledger keeps what you paid over the larger number, a short owes k
 * times the shares, and orders on the book follow at 1/k the price. Call it
 * alongside the change to the holdings themselves. Mutates the state.
 */
export function rescaleHolding(state: RailGameState, id: string, k: number): void {
  if (!(k > 0) || k === 1) return;
  const basis = state.shareBasis?.[id];
  if (basis) basis.shares *= k;
  const short = state.railShorts?.[id];
  if (short) short.shares = Math.round(short.shares * k);
  for (const o of state.orders ?? []) {
    if (o.market !== 'rail' || o.asset !== id) continue;
    o.qty = Math.max(1, Math.round(o.qty * k));
    if (o.limit !== undefined) o.limit /= k;
    if (o.stop !== undefined) o.stop /= k;
    if (o.mark !== undefined) o.mark /= k;
  }
}

/**
 * Part of what you paid for one road's shares becomes the cost of new shares
 * of another, received for them (a merger, a spin-off): `share` of the cost
 * moves over with `received` shares. Mutates the state.
 */
export function moveBasis(state: RailGameState, from: string, to: string, share: number, received: number): void {
  const b = state.shareBasis?.[from];
  if (!b || from === to || !(received > 0)) return;
  const moved = b.cost * Math.min(1, Math.max(0, share));
  const t = state.shareBasis![to];
  state.shareBasis![to] = { shares: (t?.shares ?? 0) + received, cost: (t?.cost ?? 0) + moved };
  b.cost -= moved;
  const income = state.shareIncome?.[from];
  if (income) {
    const carried = income * Math.min(1, Math.max(0, share));
    state.shareIncome![to] = (state.shareIncome![to] ?? 0) + carried;
    state.shareIncome![from] = income - carried;
  }
}

/** Dividends paid to you on a road's shares: added to what the holding has earned. Mutates the state. */
export function creditDividend(state: RailGameState, id: string, amount: number): void {
  if (!(amount > 0)) return;
  const income = (state.shareIncome ??= {});
  income[id] = (income[id] ?? 0) + amount;
}

/**
 * Selling shares takes their part of the holding's earnings with them, as it
 * does their part of the cost; selling the last of them clears it. `basisShares`
 * is the ledger's count before the sale, when it has one. Mutates the state.
 */
function keepIncomeOnSale(state: RailGameState, id: string, qty: number, basisShares: number): void {
  const income = state.shareIncome?.[id];
  if (income === undefined) return;
  const had = basisShares > 0 ? basisShares : state.holdings[id] ?? 0;
  const left = had - qty;
  if (left <= 0) delete state.shareIncome![id];
  else state.shareIncome![id] = (income * left) / had;
}

/** The dividends the shares you hold in a road have paid you since you bought them. */
export function dividendIncome(state: Pick<RailGameState, 'shareIncome'>, id: string): number {
  return state.shareIncome?.[id] ?? 0;
}

/** The average price you paid a share of a road, or undefined if it is not known. */
export function averageCost(state: Pick<RailGameState, 'shareBasis'>, id: string): number | undefined {
  const b = state.shareBasis?.[id];
  return b && b.shares > 0 ? b.cost / b.shares : undefined;
}

/**
 * Mend a game saved before founders' shares were costed: shares you hold in a road you chartered
 * that the ledger has no price for count as subscribed at par. Mutates the state and returns it.
 */
export function healFoundersBasis(state: RailGameState): RailGameState {
  for (const f of state.founded ?? []) {
    const held = state.holdings?.[f.id] ?? 0;
    if (held <= 0 || !state.companies[f.id]?.founded || f.control !== 'Founded by you') continue;
    const basis = (state.shareBasis ??= {});
    const b = basis[f.id] ?? { shares: 0, cost: 0 };
    if (b.shares < held) basis[f.id] = { shares: held, cost: b.cost + (held - b.shares) * PAR };
  }
  return state;
}

export interface RailNews {
  kind: 'season' | 'dividend' | 'market' | 'report' | 'control' | 'building' | 'finance' | 'rivals' | 'pool' | 'event' | 'scandal' | 'politics' | 'advice' | 'personal';
  text: string;
  /** Advice: the drawer where you would act on it. */
  tab?: 'railroads' | 'construction' | 'industry' | 'politics' | 'markets';
  /** The road the item is about. */
  railroad?: string;
  /** Day of the month it comes over the wire. */
  day?: number;
  /** A big event, which comes with a picture. */
  pop?: PopId;
  /** Word of next month, from a source of yours, before the papers have it. */
  tip?: boolean;
  /** The man in your pay who sends this word, so you can have his reports stop the clock. */
  from?: NewsFrom;
}

/** The men in your pay whose reports can stop the clock: the Agents drawer's posts and your broker. */
export type NewsFrom = 'lobby' | 'press' | 'detective' | 'attorney' | 'wire' | 'guards' | 'broker';

/** Mark what a month's business added to the news since `start` as word from one of your men. */
function sentBy(news: RailNews[], start: number, from: NewsFrom): void {
  for (let i = start; i < news.length; i++) news[i] = { ...news[i]!, from: news[i]!.from ?? from };
}

/** The events big enough for a picture of their own. */
export type PopId =
  | 'wedding' | 'birth' | 'mansion'
  | 'arrest' | 'warrant' | 'suit' | 'inquiry' | 'shot'
  | 'charter' | 'charterLost' | 'election'
  | 'won' | 'lost' | 'opened' | 'receiver' | 'wreck' | 'strike'
  | 'margin' | 'panic'
  | 'fortune' | 'richest';

/** A fixed day of the month for each item, so the month's news comes in a little at a time. */
export function stampDays(news: RailNews[], year: number, month: number, seed: number): RailNews[] {
  const days = new Date(year, month, 0).getDate();
  const day = (n: RailNews, i: number) => {
    if (n.kind === 'season' || n.kind === 'report') return 1;
    let h = (seed ^ (year * 12 + month) * 2654435761 ^ i * 40503) >>> 0;
    for (let k = 0; k < n.text.length; k++) h = Math.imul(h ^ n.text.charCodeAt(k), 16777619) >>> 0;
    return 2 + (h % (days - 1));
  };
  return news
    .map((n, i) => ({ ...n, day: n.day ?? day(n, i) }))
    .map((n, i) => [n, i] as const)
    .sort((a, b) => a[0].day - b[0].day || a[1] - b[1])
    .map(([n]) => n);
}

export interface RailGameState {
  scenarioId: string;
  /** The scenario's race, where it has one: who has won it, and the bonds paid by the mile. */
  race?: RaceState;
  seed: number;
  /** Months you have held each kind of post yourself. */
  experience?: Partial<Record<Post, number>>;
  year: number;
  month: number;
  rngState: number;
  cash: number;
  holdings: Record<string, number>;
  /** Business conditions: 1 normal, below 1 a slump. */
  economy: number;
  /** Market mood: multiplies fair prices. */
  market: number;
  /** Wages, coal and iron against 1865 prices. */
  costLevel: number;
  /** A moved calendar: the country's trade against the scenario's own year, scaling traffic, upkeep and the opening roads' debts. */
  eraScale?: number;
  companies: Record<string, CompanyState>;
  /** Each baron's ready money for buying shares. */
  baronCash: Record<string, number>;
  /** Tons over each stretch of track last month, keyed railroad|from~to. */
  density: Record<string, number>;
  news: RailNews[];
  archive: { year: number; month: number; items: RailNews[] }[];
  worthHistory: number[];
  /** Each line of your own account at each month's close, beside worthHistory, for the report. */
  worthBook?: WorthSnap[];
  /** Where your cash went each month, by what moved it. */
  cashBook?: CashMonth[];
  /** What schemes put in your pocket, month by month, for the report. */
  illicitBook?: IllicitMonth[];
  /** Track cut from the line it came with when spun off to a new company, by that line's id. */
  cut?: Record<string, string[]>;
  /** Fortunes and firsts already in the papers, so each is news once. */
  milestones?: string[];
  /** Roads whose annual meetings sit without calling you in; every other road calls you. */
  uncalled?: string[];
  finished: boolean;
  /** You chose to play on past the scenario's end. */
  continued?: boolean;
  /** Lines being chartered or built. */
  projects: Project[];
  /** Track opened since the game began. */
  built: BuiltSegment[];
  /** Second tracks and steel laid on existing lines. */
  upgrades?: TrackUpgrade[];
  /** Roads you have folded into others: target to buyer. */
  merged?: Record<string, string>;
  /** Roads the courts wound up after a receivership that could not save them: their track is gone from the map. */
  wound?: string[];
  /** Roads that have changed gauge. */
  gauges?: Record<string, Gauge>;
  /** Changes of gauge under way. */
  regauges?: Regauge[];
  /** Stations, yards and other works under way. */
  works?: WorkOrder[];
  /** Works an officer wants and you must fund or put off. */
  worksAsks?: WorkAsk[];
  /** Works you put off, by road, city and kind, with the month you did. */
  worksDeferred?: Record<string, number>;
  /** Crossings of the great rivers, as built, rebuilt or lost; a line's crossings not here are as the road began with them. */
  crossings?: Crossing[];
  /** Bridges and ferries being put in, rebuilt or repaired. */
  bridgeWorks?: BridgeWork[];
  /** Crossings the engineers want rebuilt or bridged, waiting on you. */
  bridgeAsks?: BridgeAsk[];
  /** Stations, yards and other works finished. */
  facilities?: Facility[];
  /** Your construction company, once organized. */
  shell?: Shell;
  /** Mines, mills, ranches and the other works you own. */
  industries?: Works[];
  /** Your shipping lines: see shipping.ts. */
  shippingLines?: ShippingLine[];
  nextLine?: number;
  nextWorks?: number;
  /** Works other capitalists have founded since the game opened. */
  rivalWorks?: RivalWorks[];
  nextRivalWorks?: number;
  /** Strikes of coal, oil, ore, salt and timber made since the game opened, your secret ones too. */
  finds?: Find[];
  /** Towns your prospectors have looked over. */
  surveyed?: string[];
  /** Town lots you hold. */
  lots?: LotHolding[];
  /** When each officer last wrote, and each piece of advice was last given, as year * 12 + month. */
  advised?: Record<string, number>;
  /** Your construction companies the papers exposed before the present one. */
  pastShells?: Shell[];
  /** The state legislatures and Congress. */
  legislatures: Record<string, Legislature>;
  /** States each railroad holds a charter in, beyond those it already runs in. */
  charters?: Record<string, string[]>;
  /** The lobbyist you have hired, if any. */
  lobbyHire?: LobbyistId;
  /** His monthly budget, on top of his salary. */
  lobbyBudget?: BudgetTier;
  /** Dollars a month for the lobbyist to spend, set by the slider; overrides lobbyBudget. */
  lobbySpend?: number;
  /** Broad selections of where he works. */
  lobbyPresets?: LobbyPreset[];
  /** Capitols you ticked or unticked by hand, overriding the presets. */
  lobbyManual?: Record<string, boolean>;
  /** His friends in each state, built by the money he spends there. */
  lobbyInfluence?: Record<string, number>;
  /** What he has brought off in each state, and for how many more months. */
  lobbyGains?: Record<string, Partial<Record<GainKind, number>>>;
  /** States that granted you land lately, and months before they will again. */
  landGrants?: Record<string, number>;
  /** Errands paid for and not yet run. */
  lobbyOrders?: ProjectOrder[];
  /** States whose judges you own, and for how many more months. */
  judges?: Record<string, number>;
  /** Railroad bonds you have bought on the Street, by road. */
  bondsHeld?: Record<string, BondHolding>;
  /** Railroad bonds the rival barons have taken from the banking houses, by baron and then road. */
  baronBonds?: Record<string, Record<string, BondHolding>>;
  /** Blocks of railroad bonds the banking houses are offering to the market. */
  bondBlocks?: BondBlock[];
  /** Roads whose bonds the houses have let go to the brokers, so they have a line on the Exchange. */
  listedBonds?: string[];
  /** Month-end prices of those roads' bonds, as a share of the face. */
  bondHistory?: Record<string, number[]>;
  /** The market's temper for railroad bonds in general, as a share of the face added to every road's (bondMarket.ts). */
  bondMood?: number;
  /** How far the Street's buying and selling has carried each road's bonds from their worth, as a share of the face. */
  bondTone?: Record<string, number>;
  /** Each bonded road's bonds at last month's end, as a share of the face: the trend men read the move from it. */
  bondPrev?: Record<string, number>;
  /** The last block's number. */
  bondBlockSeq?: number;
  /** Lawsuits and warrants against you. */
  legal?: LegalState;
  /** Bills before Congress, and the laws passed. */
  federal?: FederalState;
  /** Railroad bills before the state houses, and those lately decided. */
  stateBills?: StateBills;
  /** Standing railroad laws in each state: months left, or -1 until repealed. */
  stateLaws?: Record<string, Partial<Record<Exclude<StateLawId, 'granger'>, number>>>;
  /** Laws a rival got passed against one of your roads. */
  roadLaws?: RoadLaw[];
  /** Favours members have asked, and those who owe you. */
  favours?: Favours;
  /** The public's feeling for you in each state where your roads run, -1 to 1. */
  opinion?: Record<string, number>;
  /** Close races before the next legislative election. */
  races?: Race[];
  /** The office you hold, if any. */
  office?: Office;
  /** The office you are standing for. */
  candidacy?: Candidacy;
  /** City bosses on your retainer, sold to rivals, or fallen. */
  bosses?: BossState;
  /** Shot by an enemy: the game ended with your death. */
  shot?: boolean;
  /** Fled abroad out of the courts' reach: the game ended with your flight. */
  fled?: boolean;
  /** Overdrawn, with nothing to sell and no banker to lend: the game ended in bankruptcy. */
  ruined?: boolean;
  /** Campaign money given ahead of the next election, by legislature. */
  campaigns?: Record<string, number>;
  /** Officials elected since the game began, by office. */
  officeholders?: Officeholders;
  /** The duty on railroad iron. */
  tariff: Tariff;
  /** Companies you have founded. */
  founded: Railroad[];
  /** Roads that took a new name at a merger. */
  renamed?: Record<string, { name: string; short: string }>;
  /** What your newspaper man has running. */
  press?: Press;
  /** Secret rebates your roads pay to big shippers. */
  rebates?: RebatesState;
  /** The newspaper man and the detective in your pay. */
  agents?: Agents;
  /** Errands your agents are on, paid for on top of their wages. */
  agentJobs?: AgentJob[];
  /** What lasts after an agent's errand is done. */
  agentAfter?: AgentAfter;
  /** What you paid for the railroad shares you hold, by road. */
  shareBasis?: Record<string, ShareBasis>;
  /** Dividends the shares you hold have paid you since you bought them, by road. Begun with the Income column: older games start at nothing. */
  shareIncome?: Record<string, number>;
  /** Railroad shares you have sold short, by road. */
  railShorts?: Record<string, RailShort>;
  /** Money you have lent as a financier: to rival roads, governments and companies. */
  loansOut?: LoanOut[];
  /** What you are owed and did not get: defaults and swindles, to sue, arbitrate or forgive. */
  claims?: Claim[];
  nextClaim?: number;
  /** Each road's own log of what has happened to it, newest first. */
  roadLog?: Record<string, RoadLogEntry[]>;
  /** Interest your lending has brought in, all told. */
  lendingEarned?: number;
  nextLoanOut?: number;
  /** Borrowers asking the Street for money just now. */
  loanRequests?: LoanRequest[];
  /** Your pools, painted tape and raids on the Street. */
  schemes?: Scheme[];
  nextScheme?: number;
  /** When you last called a corner in each thing, market:asset to the month's number. */
  corners?: Record<string, number>;
  /** The plungers: speculators who trade on the Exchange and never run a road. */
  speculators?: Speculator[];
  nextSpeculator?: number;
  /** Plungers who have failed or left, so the same man does not come back. */
  specGone?: string[];
  /** Companies floated on nothing, until they are found out. */
  bogus?: BogusCompany[];
  nextLoanRequest?: number;
  /** Household bills you have not the cash for, waiting on your choice of what to sell. */
  shortfall?: Shortfall;
  /** Counter for project and company ids. */
  nextId: number;
  /** Pools holding rates up between rival lines. */
  pools: Pool[];
  /** Barons buying into lines, keyed by baron. */
  raids: Record<string, Raid>;
  /** Your reputation for sharp dealing, 0 to 100. */
  notoriety: number;
  /** A long swing in business and the market, after a panic or a boom. */
  trend: { economy: number; market: number; months: number } | null;
  /** Months the bond market stays shut after a panic. */
  creditCrunch: number;
  /** The money market's strain and the state of the crops. */
  cycle?: Cycle;
  /** The rules of a sandbox game. */
  sandbox?: Sandbox;
  /** How far each city has grown since the game opened, and how fast it grows this year. */
  cityGrowth?: CityGrowthState;
  /** Villages that have grown into towns, and are stations now. */
  promoted?: PromotedTown[];
  /** Towns that have grown into cities. */
  risen?: string[];
  /** Your account with a broker who manages money for you. */
  broker?: BrokerAccount;
  /** Government bonds, other stocks and commodities: their prices and what you hold. */
  exchange?: Exchange;
  /** Your own buying and selling, newest last, for the report. */
  ledger?: Deal[];
  /** Orders left with your broker to fill when the price comes to them. */
  orders?: StandingOrder[];
  /** Capital in your hands that belongs to other men. */
  backers?: Backers;
  /** Barons' offers to buy roads you run, waiting on your answer. */
  mergerOffers?: MergerOffer[];
  /** Your roads the treasurer expects to go to a receiver at the end of this month. */
  receiverWarnings?: ReceiverWarning[];
  nextMergerOffer?: number;
  /** When a baron last asked to buy each of your roads, as year × 12 + month − 1. */
  mergerAsked?: Record<string, number>;
  /** The year a baron of your own making began in, when his background's sums were scaled to it, and by how much. */
  backgroundYear?: number;
  backgroundScale?: number;
  /** What your family or backers have already said to you. */
  backgroundFlags?: Record<string, boolean>;
  /** Who you are. */
  player?: PlayerProfile;
  /** The baron of history you play, who no longer plays against you. */
  playingAs?: string;
  /** How hard the game plays; missing in games from before there were levels, which play as Executive. */
  difficulty?: Difficulty;
  /** Your home, family and possessions. */
  personal?: Personal;
  /** What you owe your broker for shares bought on margin. */
  marginLoan?: number;
  /** What you owe your banker, borrowed against your shares and possessions. */
  personalLoan?: number;
  /** Historical events already fired. */
  events: string[];
  /** Railroad fever in Indiana: the schemes got up, and the history already done. */
  indiana?: IndianaState;
  /** Bonds the towns have voted the railroads and are paying in, or not. */
  pledges?: Pledge[];
  /** Every road and town that has voted it bonds, as railroad|town: a town votes a road aid once. */
  pledged?: string[];
  /** Contracts the towns have already had their say on. */
  pledgeVotes?: string[];
  /** All the towns have voted, paid and refused, for the papers. */
  aidTally?: AidTally;
  /** Railroad aid acts in force, by state, with the months they have left. */
  aidActs?: Record<string, number>;
  /** Roads you run that you are keeping out of a consolidation to come, by its id. */
  stayOut?: Record<string, string[]>;
}

export type RailAction =
  | { type: 'buy'; railroad: string; shares: number; margin?: boolean }
  | { type: 'repayMargin'; amount: number }
  | { type: 'buyItem'; item: ItemId }
  | { type: 'sellItem'; item: ItemId }
  | { type: 'charity' }
  | { type: 'marry'; match: Match }
  | { type: 'moveHome'; city: string }
  | { type: 'sell'; railroad: string; shares: number }
  | { type: 'stand'; railroad: string }
  | { type: 'canvass'; railroad: string }
  | { type: 'takeControl'; railroad: string }
  | { type: 'setRates'; railroad: string; index: number }
  | { type: 'takeLoan'; amount: number }
  | { type: 'buyOutBackers' }
  | { type: 'repayLoan'; amount: number }
  | { type: 'boardSlate'; railroad: string }
  | { type: 'boardMotion'; railroad: string; motion: Motion; target?: string; name?: string; mix?: MergerMix; ratio?: number }
  | { type: 'story'; story: Story; target?: string }
  | ({ type: 'rebate' } & RebateOffer)
  | { type: 'endRebate'; id: number }
  | { type: 'hireAgent'; kind: AgentKind; id: string | null }
  | { type: 'agentJob'; job: JobId; target?: string }
  | { type: 'startScheme'; kind: SchemeKind; market: SchemeMarket; asset: string; stake?: number }
  | { type: 'endScheme'; id: number }
  | { type: 'callCorner'; market: SchemeMarket; asset: string }
  | { type: 'joinSpecPool'; spec: number; stake: number }
  | { type: 'decideClaim'; id: number; choice: ClaimChoice }
  | { type: 'tradeBogus'; id: number; shares: number; side: 'buy' | 'sell' }
  | { type: 'shortRail'; railroad: string; shares: number }
  | { type: 'coverRail'; railroad: string; shares: number }
  | { type: 'lend'; request: number; amount: number }
  | { type: 'coverShortfall'; items?: ItemId[]; shares?: Record<string, number> }
  | { type: 'boardDelegate'; railroad: string }
  /** Whether this road's annual meeting calls you in when it sits. */
  | { type: 'meetingCall'; railroad: string; call: boolean }
  | { type: 'adjournMeeting'; railroad: string }
  | { type: 'callVote'; railroad: string }
  | { type: 'flee' }
  | { type: 'spinOff'; railroad: string; pairs: string[]; shares: number; name: string }
  | { type: 'setMaintenance'; railroad: string; policy: Maintenance }
  | { type: 'setPayout'; railroad: string; payout: number }
  /** Set one of an officer's levers to a number: see LEVER_VALUES. */
  | { type: 'setLever'; railroad: string; lever: Lever; value: number }
  | { type: 'charter'; railroad: string; from: string; to: string; spec?: BuildSpec; hold?: boolean }
  /** One line through several cities, let as one contract: a project for each leg, built together, each state chartered once. */
  | { type: 'charterRoute'; railroad: string; stops: string[]; spec?: BuildSpec; hold?: boolean }
  /** A spur from the road's own line, leaving it where it comes nearest the city. */
  | { type: 'charterSpur'; railroad: string; to: string; spec?: BuildSpec; hold?: boolean }
  | { type: 'startProject'; project: string }
  | { type: 'organizeShell'; name: string }
  | { type: 'foundWorks'; kind: WorksKind; city: string; name?: string }
  | { type: 'setOfficerCut'; railroad: string; on: boolean }
  | { type: 'hireCorpOfficer'; kind: CorpKind; id: number; post: CorpPost; candidate: number }
  | { type: 'fireCorpOfficer'; kind: CorpKind; id: number; post: CorpPost }
  | { type: 'corpBoardHire'; kind: CorpKind; id: number; brief: Brief }
  | { type: 'worksLevers'; id: number; output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule; hours?: HoursRule; store?: boolean; safety?: SafetyRule; union?: UnionStance; supply?: SupplyRule }
  | { type: 'worksBonds'; id: number; amount: number; years: number }
  | { type: 'retireWorksBonds'; id: number; bond: number }
  | { type: 'worksContract'; id: number; railroad: string; tons: number; price: number; years: number }
  | { type: 'breakWorksContract'; id: number; contract: number }
  | { type: 'expandWorks'; id: number }
  | { type: 'sellWorks'; id: number }
  | { type: 'foundLine'; kind: LineKind; home: string; calls: string[]; cls: VesselClass; capital: number; name?: string }
  | { type: 'orderVessel'; id: number; cls: VesselClass }
  | { type: 'sellVessel'; id: number; vessel: number }
  | { type: 'lineCalls'; id: number; calls: string[] }
  | ({ type: 'lineLevers'; id: number } & LineLevers)
  | { type: 'linePayIn'; id: number; amount: number }
  | { type: 'lineBonds'; id: number; amount: number; years: number }
  | { type: 'retireLineBonds'; id: number; bond: number }
  | { type: 'sellLine'; id: number }
  | { type: 'survey'; city: string }
  | { type: 'buyRivalWorks'; id: number }
  | { type: 'buyLots'; city: string; amount: number }
  | { type: 'sellLots'; city: string }
  | { type: 'upgrade'; railroad: string; from: string; to: string; kind: Upgrade; markup?: string; contractor?: string; mix?: PayMix }
  | { type: 'addStop'; railroad: string; from: string; to: string; village: string; markup?: string; contractor?: string; mix?: PayMix }
  | { type: 'orderWork'; railroad: string; city: string; kind: WorkKind; markup?: string }
  | { type: 'regauge'; railroad: string; gauge: Gauge; markup?: string; contractor?: string; mix?: PayMix }
  | { type: 'hireBroker'; house: BrokerId; amount: number; risk: number; monthly: number }
  | { type: 'brokerDeposit'; amount: number }
  | { type: 'brokerWithdraw'; amount: number }
  | { type: 'brokerSet'; risk: number; monthly: number }
  | { type: 'brokerClose' }
  | { type: 'shellHire'; role: ShellRole; pick: number }
  | { type: 'shellFire'; role: ShellRole }
  | { type: 'shellAllot'; share: number }
  | { type: 'shellSell'; railroad: string; shares: number }
  | { type: 'tradeAsset'; id: string; lots: number }
  | { type: 'sellShort'; id: string; lots: number }
  | { type: 'coverShort'; id: string; lots: number }
  /** The commodity pits trade up to this week of the month (0 to 3). */
  | { type: 'exchangeWeek'; week: number }
  | { type: 'placeOrder'; order: Omit<StandingOrder, 'id' | 'placed' | 'mark' | 'armed'> }
  | { type: 'cancelOrder'; id: string }
  | { type: 'absorb'; buyer: string; target: string; payment: MergerPayment | MergerMix; name?: string }
  /** Keep a road you run out of a consolidation on the calendar, or put it back in. */
  | { type: 'stayOut'; consolidation: string; railroad: string; out: boolean }
  | { type: 'retireBonds'; railroad: string; issue: number; amount: number }
  | { type: 'cancelWork'; id: string }
  | { type: 'fundWork'; railroad: string; city: string; kind: WorkKind; markup?: string; contractor?: string; mix?: PayMix }
  /** Put in, rebuild or repair a crossing of a great river. */
  | { type: 'buildCrossing'; railroad: string; from: string; to: string; river: string; bridge: BridgeType; repair?: boolean; markup?: string; contractor?: string; mix?: PayMix }
  | { type: 'deferCrossing'; railroad: string; from: string; to: string; river: string }
  | { type: 'cancelCrossing'; id: string }
  | { type: 'deferWork'; railroad: string; city: string; kind: WorkKind }
  | { type: 'buyLegislature'; legislature: string }
  /** Push a bill in Congress: side 1 for it, -1 against. */
  | { type: 'federal'; bill: BillId; move: FederalMove; side: 1 | -1 }
  /** Work the railroad bill before a state house. */
  | { type: 'stateBill'; body: string; move: FederalMove; side: 1 | -1 }
  /** Have a friendly member bring in a bill, or a repeal. */
  | { type: 'introduceBill'; body: string; bill: StateBillId; repeal?: StateLawId; railroad?: string }
  /** Lease another road's line to one you run, at its board's asking rental. */
  | { type: 'lease'; lessee: string; lessor: string }
  /** Stand for the Senate (or Parliament) or for governor. */
  | { type: 'runForOffice'; kind: OfficeKind; body: string }
  /** Back the railroads' man in a close race. */
  | { type: 'backRace'; index: number }
  /** Put a city boss on your retainer, or let him go. */
  | { type: 'boss'; id: string; retain: boolean }
  /** Grant or refuse a member's favour. */
  | { type: 'favour'; id: number; grant: boolean }
  /** Give a leased line back, paying a year's rental. */
  | { type: 'surrenderLease'; lessor: string }
  | { type: 'setStock'; railroad: string; stock: RollingStock }
  | { type: 'setLabor'; railroad: string; policy: LaborPolicy }
  | { type: 'setSafety'; railroad: string; safety: Safety }
  | { type: 'hire'; railroad: string; post: Post; candidate: number }
  | { type: 'takePost'; railroad: string; post: Post }
  | { type: 'fire'; railroad: string; post: Post }
  | { type: 'boardHire'; railroad: string; brief: Brief }
  | { type: 'handBack'; railroad: string; lever: Lever }
  | { type: 'shellCongress' }
  | { type: 'halt'; project: string }
  | { type: 'borrowPrivately'; railroad: string; lender: string; amount: number; asked?: number }
  | { type: 'answerMergerOffer'; id: number; accept: boolean }
  | { type: 'issueBonds'; railroad: string; amount: number; bank?: string }
  | { type: 'lendToRoad'; railroad: string; amount: number; rate: number; commission: number; months: number }
  | { type: 'issueStock'; railroad: string; shares: number }
  | { type: 'buyIn'; railroad: string; shares: number }
  | { type: 'resellTreasury'; railroad: string; shares: number }
  | {
      type: 'found'; name: string; capital: number; home?: string;
      /** Shares offered to the public at par, beyond your own subscription. */
      publicShares?: number;
      /** The share of the authorized stock held back unissued in the company's treasury, to sell later. */
      reserve?: number;
      /** Bonds to sell through a banking house as the company opens. */
      bonds?: { amount: number; bank: string };
      /** The first line, filed for at once. */
      route?: { from: string; to: string; spec?: BuildSpec; hold?: boolean; /** Cities between the ends, in order. */ via?: string[] };
    }
  | { type: 'workOfficial'; project: string; official: string; move: OfficialMove }
  | { type: 'hireLobbyist'; id: LobbyistId | null }
  | { type: 'lobbyBudget'; tier: BudgetTier }
  | { type: 'lobbySpend'; amount: number }
  | { type: 'lobbyPreset'; preset: LobbyPreset; on: boolean }
  | { type: 'lobbyTarget'; body: string; on: boolean }
  | ({ type: 'lobbyOrder' } & Omit<ProjectOrder, 'odds'>)
  | { type: 'quashWarrant'; state: string }
  /** Pay damages a court ordered; `sell` sells shares and possessions to raise what cash won't cover. */
  | { type: 'payJudgment'; index: number; sell?: boolean }
  | { type: 'refuseJudgment'; index: number }
  | { type: 'hireGuards'; on: boolean }
  /** Keep playing after the scenario ends. */
  | { type: 'playOn' }
  | { type: 'campaign'; legislature: string; share: number }
  | { type: 'joinPool'; pool: string; railroad: string }
  | { type: 'declinePool'; pool: string; railroad: string }
  | { type: 'leavePool'; railroad: string }
  | { type: 'setWages'; railroad: string; wages: 'standard' | 'cut' }
  | DarkArt
  /** Buy or sell a road's bonds on the Street, by face value. */
  | { type: 'tradeBonds'; railroad: string; face: number; side: 'buy' | 'sell' }
  | { type: 'buyBondBlock'; block: number; face: number }
  /** Let a supply company of yours skim a road you run, or end it. */
  | { type: 'milkRoad'; railroad: string; on: boolean }
  /** Default on the coupon on purpose and hand the road to a receiver. */
  | { type: 'passCoupon'; railroad: string }
  /** A sealed bid at the foreclosure sale; 0 withdraws it. */
  | { type: 'foreclosureBid'; railroad: string; amount: number }
  | { type: 'endTurn' };

/** Lowest and highest rates a president can set, against the regional standard. */
export const RATE_RANGE = { min: 0.5, max: 1.5 };

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function trailing(results: MonthResult[], months = 12): { gross: number; expenses: number; interest: number; net: number } {
  const recent = results.slice(-months);
  return {
    gross: recent.reduce((s, r) => s + r.gross, 0),
    expenses: recent.reduce((s, r) => s + r.expenses, 0),
    interest: recent.reduce((s, r) => s + r.interest, 0),
    net: recent.reduce((s, r) => s + r.net, 0),
  };
}

export function operatingRatio(results: MonthResult[], months = 12): number {
  const t = trailing(results, months);
  return t.gross > 0 ? t.expenses / t.gross : 0;
}

/** Earnings a share as published: cooked books overstate them. */
export function earningsPerShare(company: CompanyState): number {
  return (trailing(company.results).net / company.shares) * cookFactor(company);
}

export function cookFactor(company: CompanyState): number {
  return (company.cooked ?? 0) > 0 ? COOK_FACTOR : 1;
}

/** Above this share of its capital in bonds, the Street wants more earnings for each dollar of a road's stock. */
export const DEBT_RISK_FROM = 0.6;
export const DEBT_RISK_SLOPE = 2.5;

/** How much more the Street asks of a debt-heavy road's earnings: 1 for a soundly capitalized road, more as bonds crowd out the stock. */
export function debtRisk(company: CompanyState): number {
  const stock = company.shares * parOf(company);
  const lev = company.bonds > 0 ? company.bonds / (company.bonds + stock) : 0;
  return 1 + DEBT_RISK_SLOPE * Math.max(0, lev - DEBT_RISK_FROM);
}

export function fairPrice(company: CompanyState, market: number): number {
  // A road of your own founding is priced on what it has earned since its line opened, not on the months it was building.
  const eps = company.founded ? runRateEarnings(company) : earningsPerShare(company);
  // A share that pays nothing is worth less to the men who buy for income, whatever it earns.
  const passed = company.dividend <= 0 && company.accounts.length > 0 && !company.founded ? NO_DIVIDEND_DISCOUNT : 1;
  // The speculators' premium is on the original share: a split divides it like everything else.
  const premium = SPECULATIVE_PREMIUM / (company.split ?? 1);
  const fair = Math.max(3, (Math.max(eps, 0) / (EARNINGS_YIELD * debtRisk(company)) + premium) * market * passed * (1 + (company.splitBuzz ?? 0)));
  // A new company trades on hope until its line opens, then comes to rest on what it earns, or on what it owns.
  return company.founded ? foundedPrice(company, market, fair) : fair;
}

/**
 * The capital paid in behind one share today: $100, halved by each two-for-one split. Bond room, receivership and
 * contractors' stock go by this. A split is a stock dividend, as in the 1860s: every certificate still says $100
 * and the dividend is declared on that face (PAR), so the same rate pays out on the larger number of shares.
 */
export function parOf(company: CompanyState): number {
  return PAR / (company.split ?? 1);
}

/** Why a line through these cities, in order, can't be let as one contract, or null. Each leg must survey; the later legs start where the earlier end. */
export function routeProblem(state: RailGameState, railroad: string, stops: string[]): string | null {
  if (stops.length < 2) return 'Choose both ends.';
  if (new Set(stops).size !== stops.length) return 'A city is picked twice.';
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  if (!rr) return 'No such road.';
  const pending = [...state.projects];
  for (let k = 1; k < stops.length; k++) {
    const why = surveyProblem(network, rr, pending, stops[k - 1]!, stops[k]!, state.year);
    if (why) return stops.length > 2 ? `${network.cities.get(stops[k - 1]!)?.name} to ${network.cities.get(stops[k]!)?.name}: ${why}` : why;
    pending.push({ id: `leg${k}`, railroad, from: stops[k - 1]!, to: stops[k]!, miles: 0, cost: 0, spent: 0, stage: 'building', monthsLeft: 0 } as Project);
  }
  return null;
}

/** Track built and cash in hand, less debts, a share: for companies founded in the game. */
export function bookValue(company: CompanyState): number {
  return Math.max(0, (company.invested + company.treasury - company.bonds) / company.shares);
}

/** A charter allows bonded debt up to this many times the share capital, as the general railroad laws did. */
export const BOND_LIMIT = 2;

/** Bonds the road may still issue under its charter: twice its share capital at par, less what it owes. */
export function bondRoom(company: CompanyState): number {
  return Math.max(0, BOND_LIMIT * company.shares * parOf(company) - company.bonds);
}

/** Floating debt: what the company owes beyond its cash. */
export function floatingDebt(company: CompanyState): number {
  return Math.max(0, -company.treasury);
}

/** Floating debt beyond which the company goes to a receiver. */
export function receivershipLimit(company: CompanyState): number {
  return RECEIVERSHIP_LIMIT * (company.bonds + (company.shares * PAR) / (company.split ?? 1));
}

/** Construction still to pay for on a company's lines. */
export function buildingLeft(state: RailGameState, railroad: string): number {
  return state.projects.filter((p) => p.railroad === railroad).reduce((s, p) => s + p.cost - p.spent, 0);
}

/** The terms on which a company could sell bonds today. */
export function bondTerms(state: RailGameState, railroad: string, amount: number, wholeLines = false): BondOffer | null {
  const inputs = bondInputs(state, railroad, amount);
  // Bonds paid out as the work goes are judged against the whole of the lines building, as if sold the day the contracts were let.
  if (inputs && wholeLines) inputs.buildingLeft = state.projects.filter((p) => p.railroad === railroad && p.stage === 'building').reduce((s, p) => s + p.cost, 0);
  return inputs ? bondOffer(inputs) : null;
}

/** What each banking house would offer for this issue; null where a house won't take it. */
export function bankOffers(state: RailGameState, railroad: string, amount: number): { bank: (typeof BANKS)[number]; offer: BankOffer | null }[] {
  const inputs = bondInputs(state, railroad, amount);
  return BANKS.filter((bank) => (bank.scenario ?? 'trunk-lines-1865') === marketOf(state.scenarioId)).map((bank) => ({ bank, offer: inputs ? bankOffer(bank, inputs, state.year, state.month) : null }));
}

function bondInputs(state: RailGameState, railroad: string, amount: number): Parameters<typeof bondOffer>[0] | null {
  const c = state.companies[railroad];
  if (!c || inDisgrace(c, state.year)) return null;
  const t = trailing(c.results);
  return ({
    operatingIncome: t.gross - t.expenses,
    bondInterest: c.bondInterest,
    amount,
    market: state.market,
    buildingLeft: buildingLeft(state, railroad),
    constructionBonds: c.constructionBonds,
    crunch: state.creditCrunch > 0,
    premium: c.controller === PLAYER ? notorietyPremium(state) * premiumTrait(state) + bondTrait(state) - treasurerDiscount(c) - federalBondDiscount(state) : 0,
    room: bondRoom(c),
    capital: c.shares * parOf(c),
    debt: c.bonds,
  });
}

/** Sinking-fund payments each month, and principal repaid or refunded when an issue falls due. */
function bondsMonth(state: RailGameState, news: RailNews[]): void {
  const world = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.issues?.length) continue;
    const short = world.network.railroads.get(id)?.short ?? id;
    const retire = (issue: BondIssue, amount: number) => {
      const a = Math.min(amount, issue.amount, c.bonds);
      c.treasury -= a;
      c.bonds -= a;
      c.bondInterest = Math.max(0, c.bondInterest - a * issue.rate);
      c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
      issue.amount -= a;
    };
    for (const issue of c.issues) {
      if (issue.sinking > 0) retire(issue, Math.round((issue.amount * issue.sinking) / 12));
      if (issue.amount <= 0 || state.year !== issue.year || state.month !== issue.month) continue;
      const bank = bankById(issue.bank);
      const due = Math.min(issue.amount, c.bonds);
      // The house offers to refund the issue at today's terms; failing that, the road pays in cash.
      const inputs = bondInputs(state, id, 0);
      const offer = bank && inputs ? bankOffer(bank, { ...inputs, amount: due, bondInterest: c.bondInterest - due * issue.rate, debt: c.bonds - due }, state.year, state.month) : null;
      if (offer) {
        c.bondInterest += due * (offer.rate - issue.rate);
        c.treasury -= due * offer.commission;
        Object.assign(issue, { rate: offer.rate, year: state.year + offer.term, sinking: offer.sinking });
        news.push({ kind: 'finance', text: `${bank!.name} refunds ${cur()}${Math.round(due).toLocaleString('en-US')} of ${short} bonds falling due, in new bonds at ${(offer.rate * 100).toFixed(1)}% to ${issue.year}.` });
      } else {
        retire(issue, due);
        // A director's loan is paid back to you; its own month says so.
        if (isDirectorLoan(issue)) continue;
        news.push({ kind: 'finance', text: issue.lender && !bank ? `${cur()}${Math.round(due).toLocaleString('en-US')} the ${short} owes ${issue.bank === 'street' ? 'on the Street' : issue.lender} falls due, and the road pays it out of the treasury.` : `${cur()}${Math.round(due).toLocaleString('en-US')} of ${short} bonds fall due and ${bank?.name ?? 'the bankers'} will not refund them. The road pays the principal out of the treasury.` });
      }
    }
    c.issues = c.issues.filter((i) => i.amount > 0);
  }
}

/** Whether you run this line and can make its decisions. */
export function canManage(state: RailGameState, railroad: string): boolean {
  const c = state.companies[railroad];
  return !!c && c.controller === PLAYER && c.receivership === 0 && !state.finished;
}

/** What the brokers keep for placing the public's subscriptions. */
export const SUBSCRIPTION_COMMISSION = 0.05;

/** What the public's subscription puts in the treasury: par, less the brokers' commission, and less again for a notorious promoter. */
export function subscriptionProceeds(state: RailGameState, shares: number): number {
  return Math.round(shares * PAR * (1 - SUBSCRIPTION_COMMISSION) * (1 - Math.min(0.3, state.notoriety / 250)));
}

/**
 * Why you can't found a company with your subscription (capital, at par),
 * the public's shares and this name, or null if you can.
 */
export function foundingProblem(state: RailGameState, name: string, capital: number, publicShares = 0): string | null {
  if (state.finished) return 'The game is over.';
  if (!name.trim()) return 'Give the company a name.';
  const mine = Math.floor(capital / PAR);
  const total = mine + publicShares;
  if (publicShares < 0 || mine <= 0) return 'Subscribe for some of the stock yourself.';
  if (total * PAR < MIN_FOUNDING_CAPITAL) return `A charter needs at least ${(MIN_FOUNDING_CAPITAL / PAR).toLocaleString('en-US')} shares, ${cur()}${MIN_FOUNDING_CAPITAL.toLocaleString('en-US')} of capital: less could hardly build a line.`;
  if (capital > state.cash) return 'You do not have that much cash.';
  if (mine / total < MIN_OWNERSHIP - 1e-9) return `You must take at least ${Math.round(MIN_OWNERSHIP * 100)}% of the stock yourself.`;
  const lower = name.trim().toLowerCase();
  if (worldOf(state).scenario.railroads.some((r) => r.name.toLowerCase() === lower)) return 'A railroad of that name already exists.';
  return null;
}

/** Shortened name for the map key: drops the trailing "Railroad". */
export function shortName(name: string): string {
  const s = name.trim().replace(/\s+(Rail ?Road|Railway|R\.R\.|RR)$/i, '');
  return s.length > 22 ? `${s.slice(0, 21)}…` : s;
}

export function railNetWorth(state: RailGameState): number {
  let worth = state.cash - (state.marginLoan ?? 0) - (state.personalLoan ?? 0) - backersCapital(state) + possessionsValue(state);
  for (const [id, n] of Object.entries(state.holdings)) worth += n * (state.companies[id]?.price ?? 0);
  return worth + poolStakes(state) + exchangeWorth(state) + railShortsWorth(state) + loansOutWorth(state) + directorLoansOwed(state) + brokerWorth(state) + (state.shell && !state.shell.exposed ? shellPortfolioWorth(state) * ownShare(state.shell) : 0) + industriesWorth(state) + shippingWorth(state) + bondsWorth(state) + lotsWorth(state);
}

/** Price per share a trade would fill at, after its own impact. */
export function fillPrice(company: CompanyState, shares: number, side: 'buy' | 'sell'): number {
  // A new road is thinly held and seldom traded until the Street has seen a year of its earnings.
  const float = company.shares * FLOAT_SHARE * (thin(company) ? THIN_FLOAT : 1);
  const impact = Math.exp((MARKET_IMPACT * shares) / float) - 1;
  // Average over the trade: half the full move.
  return company.price * (side === 'buy' ? 1 + impact / 2 : Math.max(0.05, 1 - impact / 2));
}

export function buyCost(company: CompanyState, shares: number): number {
  return fillPrice(company, shares, 'buy') * shares * (1 + COMMISSION);
}

export function sellProceeds(company: CompanyState, shares: number): number {
  return fillPrice(company, shares, 'sell') * shares * (1 - COMMISSION);
}

function rates(state: RailGameState): Rates {
  const out: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) out[id] = c.rateIndex;
  return out;
}

function noise(rng: Rng): Record<Freight, number> {
  const out = {} as Record<Freight, number>;
  for (const f of FREIGHTS) out[f] = Math.max(0.8, 1 + 0.04 * rng.gaussian());
  return out;
}

/** The crop sets how much grain there is to carry. */
function grainNoise(n: Record<Freight, number>, grain: number): Record<Freight, number> {
  return grain === 1 ? n : { ...n, grain: n.grain * grain };
}

/** Bondholders take this share of their claim in new stock when a road is sold under foreclosure. */
export const FORECLOSURE_CUT = 0.35;
/** A road is in distress when its floating debt passes this share of what would break it. */
export const DISTRESS = 0.6;

/** A road's engines, cars and shops, and what they let it do. */
export interface Plant {
  tech: Tech;
  /** Rails, from the iron and steel in its divisions. */
  rails: number;
  /** What its divisions carry against the 1865 standard. */
  capacity: number;
  /** Miles its engines run before they must be changed. */
  range: number;
}

/** The plant a road has, or would start with if the game has not yet filled it in. */
export function plantOf(state: RailGameState, id: string, world: Pick<World, 'scenario' | 'network'> = worldOf(state)): Plant {
  const { scenario, network } = world;
  const rr = network.railroads.get(id);
  const c = state.companies[id];
  const tech = c?.tech ?? (c?.founded ? newTech(state.year) : startingTech(scenario.startYear, rr?.chartered ?? scenario.startYear));
  const rails = railRating(rr);
  return { tech, rails, capacity: capacityFactor(tech, rails), range: engineRange(tech, rails) };
}

/** Each road's capacity against the 1865 standard. */
export function capacities(state: RailGameState): Record<string, number> {
  const world = worldOf(state);
  return Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world).capacity]));
}

/** How late each road's trains run, from last month's traffic against what its track and trains carry. */
export function roadDelays(state: RailGameState): Record<string, number> {
  const world = worldOf(state);
  const { network } = world;
  return Object.fromEntries(Object.keys(state.companies).map((id) => [id, network.railroads.has(id) ? roadDelay(state.density, network.railroads.get(id)!, plantOf(state, id, world).capacity) : 0]));
}

/** The best rails to be had this year. */
export function bestRails(state: RailGameState): number {
  return railFrontier(state.year, isMania(state.scenarioId) ? null : STEEL_YEAR);
}

/** What each budget does to a road's plant this month, and what it costs. Board roads replace as things wear out, or make do when the till is empty. */
function renewals(state: RailGameState, id: string, miles: number): { equipment: Budget; facilities: Budget; cost: number; works: number } {
  const c = state.companies[id]!;
  const mine = c.controller === PLAYER;
  const broke = c.treasury < 0;
  const equipment: Budget = mine ? asBudget(c.equipment) : broke ? 0 : 1;
  const facilities: Budget = mine ? asBudget(c.facilities) : broke ? 0 : 1;
  const tech = c.tech!;
  const works = budgetCost('facilities', facilities, miles, state.costLevel, behind(tech, FACILITIES_PARTS, state.year));
  const cost = budgetCost('equipment', equipment, miles, state.costLevel, behind(tech, EQUIPMENT_PARTS, state.year)) + works;
  return { equipment, facilities, cost, works };
}

/** Runs one month of operations and records the results on each company. */
function operate(state: RailGameState, rng: Rng): void {
  const world = worldOf(state);
  const { scenario, network, flows } = world;
  for (const [id, c] of Object.entries(state.companies)) c.tech ??= plantOf(state, id, world).tech;
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const budgets = Object.fromEntries(Object.keys(state.companies).map((id) => [id, renewals(state, id, network.railroads.has(id) ? routeMiles(network.railroads.get(id)!) : 0)]));
  // Last month's traffic decides how crowded each road's single track is now.
  const delay = Object.fromEntries(Object.keys(state.companies).map((id) => [id, network.railroads.has(id) ? roadDelay(state.density, network.railroads.get(id)!, plants[id]!.capacity) : 0]));
  const traffic = operateMonth({
    network,
    flows,
    rates: rates(state),
    year: state.year,
    month: state.month,
    years: state.year - scenario.startYear + (state.month - 1) / 12,
    growth: trafficGrowth(state),
    mix: tradeMix(state),
    economy: state.economy,
    noise: grainNoise(noise(rng), grainTrade(state)),
    costLevel: state.costLevel,
    scale: state.eraScale ?? 1,
    rateLevel: Math.pow(YEARLY_RATE_DRIFT, Math.max(0, state.year - scenario.startYear)),
    costMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, conditionCost(c.condition) * wageCostFactor(c) * doubleTrackSaving(network.railroads.get(id)!) * runningCostFactor(c) * worksCostFactor(state, id) * federalCostFactor(state) * stateLawCostFactor(state, id) * (c.controller === PLAYER ? runningTrait(state) : 1) * (1 + DELAY_COST * (delay[id] ?? 0)) * fuelFactor(plants[id]!.tech, plants[id]!.rails, scenario.startYear)])),
    delay,
    appeal: Object.fromEntries(Object.keys(state.companies).map((id) => [id, appealFactor(plants[id]!.tech, plants[id]!.rails, state.year)])),
    range: Object.fromEntries(Object.keys(state.companies).map((id) => [id, plants[id]!.range])),
    renewal: Object.fromEntries(Object.keys(state.companies).map((id) => [id, budgets[id]!.cost])),
    disruption: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, strikeEffect(c.strike)])),
    service: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, serviceFactor(c, state.month) * dilapidation(c.condition) * crossingService(state, id, network)])),
    boost: state.facilities?.length || state.press?.booms?.length ? Object.fromEntries(Object.keys(state.companies).map((id) => [id, boomed(worksBoost(state, network, id), pressBoost(state, id))])) : undefined,
    upkeepMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, upkeepFactor(c) * safetyUpkeep(c)])),
    interest: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, (c.bondInterest + floatingDebt(c) * FLOATING_RATE) / 12])),
    shipments: state.industries?.length || state.rivalWorks?.length ? [...(state.industries?.length ? industryShipments(state, world) : []), ...rivalShipments(state, world)] : undefined,
    rebates: state.rebates?.deals.length ? rebateDeals(state) : undefined,
  });
  recordRebates(state, traffic.rebates);
  const level = difficultyOf(state).revenue;
  for (const [id, result] of Object.entries(traffic.results)) {
    const c = state.companies[id]!;
    const works = budgets[id]!.works;
    const rounded = roundResult({ ...(c.controller === PLAYER && level !== 1 ? scaleRevenue(result, level) : result), ...(works ? { renewalWorks: works } : {}) });
    c.results.push(rounded);
    c.treasury += rounded.net;
    if (c.results.length > HISTORY) c.results.splice(0, c.results.length - HISTORY);
    c.topFlows = traffic.topFlows[id] ?? [];
    c.condition = Math.min(1, stepCondition(c) + yardCare(state, id));
    // New engines and cars bought, or old ones patched up, with the officer's skill in the buying.
    const b = budgets[id]!;
    const skillIn = (post: Post) => (c.controller === PLAYER ? c.execs?.[post]?.skill ?? 0.5 : 0.5);
    const tech = c.tech!;
    c.tech = {
      engines: stepPart(tech.engines, 'engines', b.equipment, state.year, skillIn('superintendent')),
      cars: stepPart(tech.cars, 'cars', b.equipment, state.year, skillIn('superintendent')),
      shops: stepPart(tech.shops, 'shops', b.facilities, state.year, skillIn('engineer')),
    };
  }
  state.density = Object.fromEntries(Object.entries(traffic.density).map(([k, v]) => [k, Math.round(v)]));
}

/** A month's earnings with the revenue scaled, as the difficulty level asks; the shortfall comes off the net. */
function scaleRevenue(r: MonthResult, k: number): MonthResult {
  const revenue = { ...r.revenue };
  for (const f of Object.keys(revenue) as (keyof typeof revenue)[]) revenue[f] *= k;
  const lost = r.gross * (1 - k);
  return { ...r, revenue, gross: r.gross - lost, net: r.net - lost };
}

/** Whole dollars keep the save small. */
function roundResult(r: MonthResult): MonthResult {
  const revenue = { ...r.revenue };
  for (const k of Object.keys(revenue) as (keyof typeof revenue)[]) revenue[k] = Math.round(revenue[k]);
  return {
    ...r,
    revenue,
    gross: Math.round(r.gross),
    runningCost: Math.round(r.runningCost),
    upkeep: Math.round(r.upkeep),
    ...(r.renewal ? { renewal: Math.round(r.renewal) } : {}),
    ...(r.renewalWorks ? { renewalWorks: Math.round(r.renewalWorks) } : {}),
    expenses: Math.round(r.expenses),
    interest: Math.round(r.interest),
    net: Math.round(r.net),
    tonMiles: Math.round(r.tonMiles),
    passengerMiles: Math.round(r.passengerMiles),
  };
}

/** After June and December: publish the half-year's accounts and declare a dividend. */
function closeHalf(state: RailGameState, news: RailNews[]): void {
  const half: 1 | 2 = state.month === 6 ? 1 : 2;
  const { scenario } = worldOf(state);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    const t = trailing(c.results, 6);
    const eps = (t.net / c.shares) * cookFactor(c);
    const leased = leaseDividend(state, rr.id);
    let dividend = leased !== null ? leased : c.receivership > 0 ? 0 : c.controller === PLAYER && c.parRate !== undefined ? Math.round(PAR * c.parRate * 50) / 100 : Math.max(0, Math.floor(eps * c.payout * 2) / 2);
    // A careful board pays only what it has in the bank. You may borrow to pay.
    if (c.controller !== PLAYER && leased === null) {
      dividend = Math.min(dividend, Math.max(0, Math.floor((c.treasury / c.shares) * 2) / 2));
      // And a road whose bondholders take most of what it earns pays its shareholders little or nothing, the more so in hard times.
      const cover = t.interest > 0 ? (t.net + t.interest) / t.interest : 99;
      const tight = state.creditCrunch > 0 || state.economy < 0.96 ? HARD_TIMES_COVER : 0;
      if (cover < THIN_COVER + tight) dividend = 0;
      else if (cover < SLIM_COVER + tight) dividend = Math.floor(dividend) / 2;
    }
    c.treasury -= dividend * c.shares;
    c.accounts.push({ year: state.year, half, gross: t.gross, expenses: t.expenses, interest: t.interest, net: t.net, earningsPerShare: eps, dividend });
    const before = c.dividend;
    c.dividend = dividend * 2;
    const held = state.holdings[rr.id] ?? 0;
    if (held > 0 && dividend > 0) {
      state.cash += held * dividend;
      creditDividend(state, rr.id, held * dividend);
    }
    railShortDividend(state, rr.id, dividend);
    shellDividend(state, rr.id, dividend);
    // The barons live on their dividends too.
    for (const [who, n] of Object.entries(c.stakes)) if (who !== BOARD && dividend > 0) state.baronCash[who] = (state.baronCash[who] ?? 0) + n * dividend;
    if (state.worthHistory.length > 0 && before > 0 && Math.abs(c.dividend - before) / before >= 0.25) {
      news.push({ kind: 'dividend', text: `The ${rr.name} ${c.dividend > before ? 'raises' : 'cuts'} its dividend to ${cur()}${c.dividend.toFixed(2)} a share a year, from ${cur()}${before.toFixed(2)}.` });
    } else if (state.worthHistory.length > 0 && before > 0 && c.dividend === 0) {
      news.push({ kind: 'dividend', text: `The ${rr.name} passes its dividend.` });
    }
  }
}

/** A newspaper boom lifts every kind of traffic on the road, on top of what its works bring. */
function boomed(boost: Partial<Record<RevenueSource, number>>, lift: number): Partial<Record<RevenueSource, number>> {
  if (lift === 1) return boost;
  const out: Partial<Record<RevenueSource, number>> = {};
  for (const k of [...FREIGHTS, 'local'] as RevenueSource[]) out[k] = (boost[k] ?? 1) * lift;
  return out;
}

/** How much of a split's extra demand is still to come each month. */
export const SPLIT_BUZZ_FADE = 0.7;

/** Below this share of the stock in the public's hands there is no market in it to speak of. */
export const CLOSE_HELD = 0.05;

/** A road whose stock is nearly all held by you is quoted at what it earns: there is no one left to bid it up or offer it down. */
export function closelyHeld(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && c.shares > 0 && publicShares(state, id) / c.shares < CLOSE_HELD && (state.holdings[id] ?? 0) > 0;
}

function movePrices(state: RailGameState, rng: Rng): void {
  // Weeks already traded on the exchange this month have done part of the month's moving.
  const weeks = state.exchange?.week ?? 0;
  const pull = 0.25 - RAIL_WEEK_PULL * weeks;
  const noise = 0.025 * Math.sqrt(1 - 0.25 * weeks);
  for (const [id, c] of Object.entries(state.companies)) {
    // The buyers a split brought in have mostly bought within half a year.
    if (c.splitBuzz) c.splitBuzz = c.splitBuzz < 0.005 ? undefined : c.splitBuzz * SPLIT_BUZZ_FADE;
    if (c.splitBuzz === undefined) delete c.splitBuzz;
    const fair = fairPrice(c, state.market);
    const shake = c.price * noise * (thin(c) ? PROSPECT_NOISE : 1) * (state.sandbox?.volatility ?? 1) * rng.gaussian();
    const next = closelyHeld(state, id) ? fair : c.price + pull * (fair - c.price) + shake;
    c.price = Math.max(2, Math.round(next * 8) / 8);
    c.priceHistory.push(c.price);
    if (c.priceHistory.length > HISTORY) c.priceHistory.splice(0, c.priceHistory.length - HISTORY);
  }
}

function moveConditions(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const before = state.economy;
  // Conditions drift back to normal, or toward a boom or slump after a big event.
  const e = state.trend?.economy ?? 1;
  const m = state.trend?.market ?? 1;
  state.economy = Math.min(1.15, Math.max(0.72, e + 0.9 * (state.economy - e) + 0.015 * rng.gaussian()));
  state.market = Math.min(1.3, Math.max(0.6, m + 0.85 * (state.market - m) + 0.03 * (state.sandbox?.volatility ?? 1) * rng.gaussian()));
  if (state.trend && --state.trend.months <= 0) state.trend = null;
  if (state.creditCrunch > 0) state.creditCrunch -= 1;
  if (state.worthHistory.length > 0) {
    if (before >= 0.95 && state.economy < 0.95) news.push({ kind: 'market', text: 'Trade is slackening. Freight offerings are down along the trunk lines.' });
    if (before <= 1.05 && state.economy > 1.05) news.push({ kind: 'market', text: isMania(state.scenarioId) ? 'Business is brisk. The goods sheds are full and the lines short of wagons.' : 'Business is brisk. The freight houses are full and the roads short of cars.' });
  }
}

/** You set a lever an executive holds: they may resign over it. */
function noteOverrule(next: RailGameState, railroad: string, lever: Lever): void {
  const quit = overrule(next.companies[railroad]!, lever);
  if (quit) next.news.push({ kind: 'control', text: `${quit} resigns from the ${worldOf(next).network.railroads.get(railroad)!.short}. You have overruled once too often.` });
}

/** What a second track or steel relay would cost on one stretch, after the engineer and the tariff. */
/** The contractor and payment an upgrade or a change of gauge names, checked; older actions name only your company's markup. */
export function contractTermsOf(state: RailGameState, a: { markup?: string; contractor?: string; mix?: PayMix }): ContractTerms | null {
  const contractor = a.contractor ?? (a.markup !== undefined ? 'shell' : 'local');
  const terms: ContractTerms = { contractor, ...(contractor === 'shell' ? { markup: a.markup ?? '5' } : {}), ...(a.mix ? { mix: a.mix } : {}) };
  if (termsProblem(terms)) return null;
  if (contractor === 'shell' && !shellActive(state)) return null;
  return terms;
}

export function upgradeQuote(state: RailGameState, railroad: string, from: string, to: string, kind: Upgrade): number {
  if (kind === 'stop') return 0;
  const { network } = worldOf(state);
  const seg = network.railroads.get(railroad)?.segments.find((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from));
  if (!seg) return 0;
  const hilly = !!(network.cities.get(seg.from)?.hilly && network.cities.get(seg.to)?.hilly);
  const c = state.companies[railroad]!;
  return Math.round((upgradeCost(seg.miles, kind, state.year, hilly) * constructionFactor(c) * (c.controller === PLAYER ? buildCostTrait(state) : 1) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000;
}

/** Why this stretch can't be upgraded this way, or null. */
export function upgradeProblem(state: RailGameState, railroad: string, from: string, to: string, kind: Upgrade): string | null {
  const seg = worldOf(state).network.railroads.get(railroad)?.segments.find((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from));
  if (!seg) return 'No such stretch of track.';
  if (kind === 'double' && seg.double) return 'Already double track.';
  if (kind === 'steel' && seg.rail === 'steel') return 'Already laid with steel.';
  if (kind === 'steel' && state.year < STEEL_YEAR) return `No American mill rolls steel rails until ${STEEL_YEAR}.`;
  if (state.projects.some((p) => p.railroad === railroad && p.upgrade === kind && ((p.from === from && p.to === to) || (p.from === to && p.to === from)))) return 'The work is already under way.';
  return null;
}

/** A village a division could add a stop at: where it lies, what it costs to reach and what it would bring. */
export interface StopOption {
  town: Town;
  /** Miles off the line. */
  off: number;
  /** Miles of feeder to reach it. */
  feeder: number;
  /** Depot, right of way and feeder, before the contractor's terms. */
  cost: number;
  /** Months to build. */
  months: number;
  /** People there now. */
  people: number;
  /** Local business a year it would bring, to start. */
  business: number;
  /** Aid bonds a booster village promises. */
  aid: number;
}

function divisionOf(state: RailGameState, railroad: string, from: string, to: string): Segment | undefined {
  return worldOf(state).network.railroads.get(railroad)?.segments.find((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from));
}

/** Villages near a division that it passes by without stopping, with what a stop at each would cost and bring. */
export function stopOptions(state: RailGameState, railroad: string, from: string, to: string): StopOption[] {
  const { network } = worldOf(state);
  const seg = divisionOf(state, railroad, from, to);
  const c = state.companies[railroad];
  if (!seg || !c) return [];
  const a = network.cities.get(seg.from);
  const b = network.cities.get(seg.to);
  if (!a || !b) return [];
  const start: [number, number] = seg.junction?.at ?? [a.lon, a.lat];
  const hilly = !!(a.hilly && b.hilly);
  const factor = constructionFactor(c) * (c.controller === PLAYER ? buildCostTrait(state) : 1) * TARIFF_FACTOR[state.tariff ?? 'war'];
  const years = Math.max(0, state.year - startYearOf(state));
  return villagesNear(network, start, [b.lon, b.lat], seg.stops ?? []).map(({ town, off }) => {
    const feeder = feederMiles(off);
    const raw = DEPOT_COST + (town.character === 'grasping' ? GRASPING_COST : 0) + feeder * COST_PER_MILE * (hilly ? HILL_FACTOR : 1);
    const people = townPopulation(town, years);
    return {
      town, off, feeder,
      cost: Math.round((raw * factor) / 1000) * 1000,
      months: 2 + Math.floor(feeder / 5),
      people: Math.round(people / 50) * 50,
      business: Math.round((people * TRADE_LOCAL[town.trade]) / 100) * 100,
      aid: town.character === 'booster' ? Math.round((town.population * AID_PER_PERSON) / 1000) * 1000 : 0,
    };
  });
}

/** Why a stop can't be added at this village on this division, or null. */
export function stopProblem(state: RailGameState, railroad: string, from: string, to: string, village: string): string | null {
  const seg = divisionOf(state, railroad, from, to);
  if (!seg) return 'No such stretch of track.';
  if (seg.stops?.includes(village)) return 'The line already stops there.';
  if (state.projects.some((p) => p.railroad === railroad && p.upgrade === 'stop' && p.stop === village)) return 'The depot is already being built.';
  if (!stopOptions(state, railroad, from, to).some((o) => o.town.name === village)) return 'Too far off the line.';
  return null;
}

/** The village stop is finished: the depot joins the division, built in this game or the scenario's own. Mutates the state. */
function openStop(state: RailGameState, p: Project): Town | undefined {
  const { network } = worldOf(state);
  const from = network.cities.get(p.from);
  const to = network.cities.get(p.to);
  const ends: [[number, number], [number, number]] | undefined = from && to ? [p.junction?.at ?? [from.lon, from.lat], [to.lon, to.lat]] : undefined;
  const town = p.stop ? townByName(p.stop, ends) : undefined;
  if (!town) return undefined;
  const opened = state.year + (state.month - 1) / 12;
  const same = (x: { railroad: string; from: string; to: string }) => x.railroad === p.railroad && ((x.from === p.from && x.to === p.to) || (x.from === p.to && x.to === p.from));
  const b = state.built.find(same);
  if (!b) {
    (state.upgrades ??= []).push({ railroad: p.railroad, from: p.from, to: p.to, stop: town.name, opened });
    return town;
  }
  if (b.stops?.includes(town.name)) return town;
  // Keep the stops in order along the line, with the drawn bends beside them when the line has them.
  const a = network.cities.get(b.from);
  const start: [number, number] = b.junction?.at ?? (a ? [a.lon, a.lat] : town.at);
  const along = (name: string, at?: [number, number]) => pointMiles(start, at ?? townByName(name, ends)?.at ?? start);
  const stops = b.stops ?? [];
  const bends = (b.via?.length ?? 0) === stops.length;
  const k = stops.filter((n, i) => along(n, bends ? b.via?.[i] : undefined) < along(town.name, town.at)).length;
  b.stops = [...stops.slice(0, k), town.name, ...stops.slice(k)];
  if (bends) b.via = [...(b.via ?? []).slice(0, k), town.at, ...(b.via ?? []).slice(k)];
  return town;
}

/** Monthly chance a rival management lays a second track where its single track is full. */
export const RIVAL_DOUBLE_CHANCE = 0.2;

/** Other managements double their busiest single track once it is full and they can pay for it. Mutates the state. */
export function rivalDoubling(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const world = worldOf(state);
  const { network } = world;
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id);
    if (!rr || c.controller === PLAYER || c.receivership > 0) continue;
    if (state.projects.some((p) => p.railroad === id && p.upgrade)) continue;
    const plant = plantOf(state, id, world).capacity;
    const full = rr.segments.filter((s) => !s.double && segmentLoad(state.density, id, s, plant) >= 0.95 && !upgradeProblem(state, id, s.from, s.to, 'double'));
    const seg = full.sort((a, b) => segmentLoad(state.density, id, b, plant) - segmentLoad(state.density, id, a, plant))[0];
    if (!seg || !rng.chance(RIVAL_DOUBLE_CHANCE)) continue;
    const cost = upgradeQuote(state, id, seg.from, seg.to, 'double');
    if (c.treasury < cost * 0.6) continue;
    state.projects.push({ id: `p${state.nextId++}`, railroad: id, owner: c.controller, from: seg.from, to: seg.to, miles: seg.miles, cost, spent: 0, stage: 'building', monthsLeft: 0, spec: { ...DEFAULT_SPEC, double: true }, upgrade: 'double' });
    const name = (x: string) => network.cities.get(x)!.name;
    news.push({ kind: 'building', railroad: id, text: `The ${rr.short} lets contracts for a second track from ${name(seg.from)} to ${name(seg.to)}, ${seg.miles} miles: ${cur()}${cost.toLocaleString('en-US')}. Its single track is full.` });
  }
}

/** In January, the builders' new models, and a word on how far your roads are behind them. */
function plantNews(state: RailGameState, news: RailNews[]): void {
  if (state.month !== 1) return;
  const { network } = worldOf(state);
  for (const part of TECH_PARTS) {
    const g = newThisYear(part, state.year);
    if (!g || state.year <= startYearOf(state)) continue;
    const yours = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER && c.tech).map(([id]) => network.railroads.get(id)?.short ?? id);
    news.push({ kind: 'advice', tab: 'railroads', text: `${PART_LABEL[part]}: ${g.name} come into use this year. ${g.blurb}${yours.length ? ` Roads that keep the old ${part === 'shops' ? 'works' : part} will fall behind their rivals; the ${part === 'shops' ? 'chief engineer' : 'superintendent'}'s budget decides how fast ${yours.length === 1 ? `the ${yours[0]}` : 'your roads'} catch up.` : ''}` });
  }
}

/** Running cost added for each unit of delay: crews and engines idle on the sidings. */
const DELAY_COST = 0.5;
/** Double track saves running costs: no waiting on sidings for trains the other way. */
export const DOUBLE_SAVING = 0.06;
function doubleTrackSaving(rr: Railroad): number {
  const miles = routeMiles(rr);
  return miles ? 1 - (DOUBLE_SAVING * doubleTrackMiles(rr)) / miles : 1;
}

/**
 * Pay the contractors for a month's work: cash from the treasury, bonds at par, new stock at a discount, or a mix.
 * When your own company holds the contract it keeps its margin, in the same paper. Mutates the state.
 */
export function payContract(state: RailGameState, railroad: string, terms: ContractTerms, spend: number, mine = true): void {
  const c = state.companies[railroad]!;
  // What the contractors will not take in bonds or stock they want in cash.
  const { cash, bonds, stock, bondRate, construction } = contractSplit(state, railroad, terms, spend);
  c.treasury -= cash;
  if (bonds > 0) {
    c.bonds += bonds;
    c.bondInterest += bonds * bondRate;
    if (construction) c.constructionBonds += bonds;
  }
  const shares = stock > 0 ? Math.round(stock / (Math.max(1, c.price) * CONTRACTOR_STOCK_PRICE)) : 0;
  c.shares += shares;
  if (shares > 0) noteStock(state, c, shares);
  if (terms.contractor === 'shell' && mine) takeMarginOn(state, railroad, terms.markup, spend, { bonds, shares });
}

/** The cash part of a month's bill: only that needs the contractors' credit. */
export function cashDue(terms: ContractTerms | undefined, spend: number, state?: RailGameState, railroad?: string): number {
  if (state && railroad && state.companies[railroad]) return contractSplit(state, railroad, terms, spend).cash;
  return Math.round(spend * payMix(terms).cash);
}

/** Booster towns pay the aid bonds they voted, or some of them think better of it. Mutates the state. */
function townAid(state: RailGameState, rng: Rng, news: RailNews[], towns: Town[], short: string, mine: boolean, railroad?: string): void {
  const boosters = towns.filter((t) => t.character === 'booster');
  if (!boosters.length) return;
  const paid: Town[] = [];
  const reneged: Town[] = [];
  for (const t of boosters) (rng.chance(state.economy < 0.95 ? AID_PAID - 0.2 : AID_PAID) ? paid : reneged).push(t);
  const c = state.companies[railroad ?? state.built[state.built.length - 1]!.railroad]!;
  const amount = Math.round(paid.reduce((s, t) => s + t.population * AID_PER_PERSON, 0) / 1000) * 1000;
  c.treasury += amount;
  if (!mine) return;
  if (amount > 0) news.push({ kind: 'politics', text: `${paid.map((t) => t.name).join(', ')} pay${paid.length === 1 ? 's' : ''} the ${cur()}${amount.toLocaleString('en-US')} in aid bonds voted for the ${short} depot${paid.length === 1 ? '' : 's'}.` });
  if (reneged.length) news.push({ kind: 'politics', text: `${reneged.map((t) => t.name).join(' and ')} repudiate${reneged.length === 1 ? 's' : ''} the aid bonds voted for the ${short}. The courts will take years over it.` });
}

/** The track a finished project lays down, and the towns it stops at. */
function openedSegment(state: RailGameState, network: Network, p: Project): { seg: BuiltSegment; onTheWay: Town[] } {
  const spec = p.spec ?? DEFAULT_SPEC;
  const level = stopLevel(spec);
  const target = network.cities.get(p.to)!;
  const start: [number, number] = p.junction?.at ?? [network.cities.get(p.from)!.lon, network.cities.get(p.from)!.lat];
  const onTheWay = level === 'direct' ? [] : (p.junction ? townsBetween(network, start, [target.lon, target.lat], level) : townsOnRoute(network, p.from, p.to, level)).map((x) => x.town);
  const hamlets = hamletsOn(pointMiles(start, [target.lon, target.lat]), level);
  const seg: BuiltSegment = {
    railroad: p.railroad, from: p.from, to: p.to, miles: p.miles, ...(spec.double ? { double: true } : {}), ...(spec.rail === 'steel' ? { rail: 'steel' as const } : {}),
    ...(spec.towns && !spec.stops ? { towns: true } : {}),
    ...(onTheWay.length ? { stops: onTheWay.map((x) => x.name), via: onTheWay.map((x) => x.at) } : {}),
    ...(hamlets ? { hamlets } : {}),
    ...(p.junction ? { junction: p.junction } : {}),
    opened: state.year + (state.month - 1) / 12,
  };
  return { seg, onTheWay };
}

/** A road's first twelve months with its new lines open, from a dry run of the traffic model. */
export interface FirstYear {
  revenue: Record<RevenueSource, number>;
  gross: number;
  expenses: number;
  interest: number;
  net: number;
}

/**
 * What a road would earn in the twelve months after its lines now chartered
 * or building opened, were they opened today: every project of the road is laid as
 * finished and a year of traffic is run on a copy of the game, in an average
 * season with no luck either way. Rivals' lines stay as they are.
 */
export function firstYearEstimate(state: RailGameState, railroad: string): FirstYear | null {
  const projects = state.projects.filter((p) => p.railroad === railroad && !p.upgrade);
  if (!state.companies[railroad]) return null;
  const trial: RailGameState = structuredClone(state);
  const { network } = worldOf(trial);
  for (const p of projects) trial.built = [...trial.built, openedSegment(trial, network, p).seg];
  trial.projects = trial.projects.filter((p) => p.railroad !== railroad || p.upgrade);
  const c = trial.companies[railroad]!;
  // A steady rng: the noise it draws is the same every time the sheet is drawn.
  const rng = new Rng(0x5eed);
  // One month in each season stands for its quarter: a third of the work of running all twelve.
  for (let k = 0; k < 12; k++) {
    if (k % 3 === 0) operate(trial, rng);
    trial.month = trial.month === 12 ? 1 : trial.month + 1;
    if (trial.month === 1) trial.year += 1;
  }
  const months = c.results.slice(-4);
  const sum = (f: (r: MonthResult) => number) => 3 * months.reduce((t, r) => t + f(r), 0);
  const revenue = {} as Record<RevenueSource, number>;
  for (const r of months) for (const [k, v] of Object.entries(r.revenue) as [RevenueSource, number][]) revenue[k] = (revenue[k] ?? 0) + 3 * v;
  return { revenue, gross: sum((r) => r.gross), expenses: sum((r) => r.expenses), interest: sum((r) => r.interest), net: sum((r) => r.net) };
}

/** A month of chartering and construction. */
function buildLines(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  const name = (id: string) => network.cities.get(id)!.name;
  const keep: Project[] = [];
  for (const p of state.projects) {
    const c = state.companies[p.railroad]!;
    const rr = network.railroads.get(p.railroad)!;
    // A receiver lets nothing and cancels nothing: the work waits on the reorganisation.
    if (c.receivership > 0) {
      keep.push(p);
      continue;
    }
    if (c.controller !== (p.owner ?? PLAYER)) {
      if ((p.owner ?? PLAYER) === PLAYER) news.push({ kind: 'building', text: `Work stops on the ${rr.short} line from ${name(p.from)} to ${name(p.to)}. The new management has no use for it.` });
      continue;
    }
    if (p.stage === 'charter') {
      p.monthsLeft -= 1;
      if (p.monthsLeft > 0) {
        keep.push(p);
      } else {
        const where = p.states?.length ? p.states.join(' and ') : 'the state';
        const mine = (p.owner ?? PLAYER) === PLAYER;
        const outcome = voteCharter(state, p, rng);
        if (outcome === 'granted' || outcome === 'conditions') {
          grantCharters(state, p);
          p.stage = 'building';
          const uk = isMania(state.scenarioId);
        news.push({ ...(mine ? { pop: 'charter' as const } : {}), kind: 'building', text: uk
          ? (outcome === 'granted'
            ? `The ${rr.name} Act passes, for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let: work waits on your word.' : ' The surveyors and the navvies go out.'}`
            : `The ${rr.short} bill for the line from ${name(p.from)} to ${name(p.to)} passes, but the committee has written in a station at every market town and a cheap train more each day. The line will cost ${cur()}${p.cost.toLocaleString('en-US')}.`)
          : outcome === 'granted'
            ? `${where} grants the ${rr.name} a charter for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let: work waits on your word.' : ' Survey crews and graders go out.'}`
            : `${where} passes the ${rr.short} charter from ${name(p.from)} to ${name(p.to)}, but with conditions: a depot in every county seat and a tax on gross earnings. The line will cost ${cur()}${p.cost.toLocaleString('en-US')}.` });
          keep.push(p);
        } else if (outcome === 'delayed') {
          news.push({ kind: 'politics', text: `The committee holds the ${rr.short} ${isMania(state.scenarioId) ? 'bill' : 'charter'} over for hearings. ${mine ? 'There are two more months to work the officials.' : 'It will be decided in two months.'}` });
          keep.push(p);
        } else {
          news.push({ ...(mine ? { pop: 'charterLost' as const } : {}), kind: 'building', text: isMania(state.scenarioId) ? `The committee throws out the ${rr.short} bill for a line from ${name(p.from)} to ${name(p.to)}. The rival interests had the votes.` : `${where} turns down the ${rr.short} charter from ${name(p.from)} to ${name(p.to)}. The rival interests had the votes.` });
        }
      }
      continue;
    }
    // A charter on paper: nothing is spent until the company lets the contracts.
    if (p.held) {
      keep.push(p);
      continue;
    }
    const spec = p.spec ?? DEFAULT_SPEC;
    const contractor = contractorById(spec.contractor);
    const mine = (p.owner ?? PLAYER) === PLAYER;
    // A crooked contractor finds extras the survey never mentioned.
    if (p.spent > 0 && rng.chance((1 - contractor.honesty) * 0.2)) {
      const extra = Math.round((p.cost * (0.03 + rng.next() * 0.05)) / 1000) * 1000;
      p.cost += extra;
      p.padded = (p.padded ?? 0) + extra;
      news.push({ kind: 'building', text: `${contractor.name} send in a bill for extras on the ${rr.short} line to ${name(p.to)}: rock cuts, culverts and fill the survey never mentioned. It adds ${cur()}${extra.toLocaleString('en-US')}.` });
      extrasShock(c, extra, rr.short, news, p.railroad);
    }
    const spend = Math.min(p.cost - p.spent, p.months ? Math.ceil(p.cost / p.months) : Math.round((p.cost * buildPace(spec)) / p.miles));
    // Contractors give a company credit, but not without end. Paid in paper, they ask no credit.
    const split = contractSplit(state, p.railroad, spec, spend);
    const cashPart = split.cash;
    if (cashPart > 0 && cashPart - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
      const paper = [split.refused.bonds && 'bonds', split.refused.stock && 'stock'].filter(Boolean).join(' or ');
      if (!p.stalled) stallShock(c, rr.short, news, p.railroad);
      if (!p.stalled) news.push({ kind: 'building', text: `Work stops on the ${rr.short} line from ${name(p.from)} to ${name(p.to)}. ${paper ? `The contractors will take no more of the road's ${paper}, and want` : 'The contractors want'} paying before they lay another mile.` });
      p.stalled = true;
      keep.push(p);
      continue;
    }
    if (p.stalled) news.push({ kind: 'building', text: `The contractors are back at work on the ${rr.short} line to ${name(p.to)}.` });
    p.stalled = false;
    p.spent += spend;
    payContract(state, p.railroad, spec, spend, mine);
    c.invested += spend;
    if (p.spent >= p.cost && p.upgrade === 'stop') {
      const town = openStop(state, p);
      if (town) {
        townAid(state, rng, news, [town], rr.short, mine, p.railroad);
        news.push({ kind: 'building', text: `The ${rr.short} opens a depot at ${town.name}, on its ${name(p.from)} and ${name(p.to)} line. The first trains stop there next month.` });
      }
    } else if (p.spent >= p.cost && p.upgrade) {
      (state.upgrades ??= []).push({ railroad: p.railroad, from: p.from, to: p.to, ...(p.upgrade === 'double' ? { double: true } : { rail: 'steel' as const }) });
      if (p.upgrade === 'steel') {
        // New steel puts that stretch in first-class order.
        const all = routeMiles(rr);
        if (all > 0) c.condition = (c.condition * (all - p.miles) + 0.95 * p.miles) / all;
      }
      news.push({ kind: 'building', text: p.upgrade === 'double' ? `The second track opens on the ${rr.short} from ${name(p.from)} to ${name(p.to)}. Trains no longer wait on the sidings.` : `The ${rr.short} finishes relaying ${name(p.from)} to ${name(p.to)} with Bessemer steel.` });
    } else if (p.spent >= p.cost) {
      // The new track joins the line in the state it was built to.
      const oldMiles = routeMiles(rr);
      const built = Math.max(0.2, QUALITY[spec.quality].condition - (1 - contractor.honesty) * 0.2);
      c.condition = (c.condition * oldMiles + built * p.miles) / (oldMiles + p.miles);
      const { seg, onTheWay } = openedSegment(state, network, p);
      state.built.push(seg);
      recordCrossings(state, p.railroad, p.from, p.to, spec.crossings, p.junction?.at);
      townAid(state, rng, news, onTheWay, rr.short, mine);
      news.push({ ...(mine ? { pop: 'opened' as const } : {}), kind: 'building', text: p.junction ? `The ${rr.name} opens its spur to ${name(p.to)}, ${p.miles} miles from the junction on its ${name(p.junction.on[0])} and ${name(p.junction.on[1])} line. The first trains run next month.` : `The ${rr.name} opens its line from ${name(p.from)} to ${name(p.to)}, ${p.miles} miles. The first trains run next month.` });
      const aid = aidFor(state, p.from, p.to, p.miles, mine);
      if (aid > 0) {
        c.treasury += aid;
        news.push({ kind: 'politics', text: `The towns along the new ${rr.short} line vote ${cur()}${aid.toLocaleString('en-US')} in aid bonds, payable to the company.` });
      }
    } else {
      keep.push(p);
    }
  }
  state.projects = keep;
  for (const c of Object.values(state.companies)) if (c.constructionBonds && !keep.some((p) => state.companies[p.railroad] === c)) c.constructionBonds = 0;
}

/**
 * Lines that can't carry their floating debt go to a receiver. After the
 * receivership the court either reorganises the road under an independent
 * board, which takes up the work the receiver left standing, or winds it up.
 */
function checkSolvency(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { scenario } = worldOf(state);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id];
    if (!c) continue;
    if (c.receivership > 0) {
      c.receivership -= 1;
      if (c.receivership > 0) continue;
      c.payout = PAYOUT;
      if (c.sale) {
        foreclosureSale(state, rng, rr.id, news);
        resumeWorks(state, rr.id, news);
        continue;
      }
      if (beyondSaving(state, rr.id)) {
        windUp(state, rr.id, news);
        continue;
      }
      const debt = floatingDebt(c);
      c.bonds += debt;
      c.bondInterest += debt * REORGANISATION_RATE;
      c.treasury = Math.max(0, c.treasury);
      c.distress = false;
      // The court seats a board of its own choosing; the stockholders may vote it out at a meeting like any other.
      c.controller = BOARD;
      const yours = (state.holdings[rr.id] ?? 0) > c.shares / 2 ? ' You hold the votes to put it out again at a special meeting.' : '';
      const year = trailing(c.results, 12);
      if (year.gross - year.expenses < c.bondInterest) {
        // The road cannot earn its interest even now, so it is sold under foreclosure:
        // the bondholders give up part of their claim and take new stock for it.
        const cut = c.bonds * FORECLOSURE_CUT;
        const issued = Math.round(c.shares * FORECLOSURE_CUT);
        c.bonds -= cut;
        c.bondInterest *= 1 - FORECLOSURE_CUT;
        c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
        for (const issue of c.issues ?? []) issue.amount *= 1 - FORECLOSURE_CUT;
        writeDownBonds(state, rr.id, 1 - FORECLOSURE_CUT);
        c.price = Math.max(2, Math.round((c.price * c.shares) / (c.shares + issued) * 8) / 8);
        c.shares += issued;
        news.push({ kind: 'finance', railroad: rr.id, text: `The ${rr.name} is sold under foreclosure at the courthouse door. It could not earn its interest, so the bondholders write off ${cur()}${Math.round(cut).toLocaleString('en-US')} of their claim and take ${issued.toLocaleString('en-US')} new shares for it. The old stock is watered by a third, the fixed charges are lighter, and an independent board named by the court takes the chair.${yours}` });
      } else {
        news.push({ kind: 'finance', railroad: rr.id, text: `The ${rr.name} comes out of receivership. ${debt > 0 ? `Its floating debt of ${cur()}${Math.round(debt).toLocaleString('en-US')} is funded in new bonds at ${Math.round(REORGANISATION_RATE * 100)}%, and ` : ''}an independent board named by the court takes the chair.${yours}` });
      }
      resumeWorks(state, rr.id, news);
      continue;
    }
    if (floatingDebt(c) <= receivershipLimit(c)) {
      // The Street hears of a road in trouble before the court does.
      const share = floatingDebt(c) / receivershipLimit(c);
      if (share > DISTRESS && !c.distress) {
        c.distress = true;
        news.push({ kind: 'finance', railroad: rr.id, text: `The ${rr.name} is said to be borrowing at two per cent a month to meet its coupons. Its floating debt stands at ${cur()}${Math.round(floatingDebt(c)).toLocaleString('en-US')}, and the Street is asking how long it can go on.` });
      } else if (share < DISTRESS / 2) c.distress = false;
      continue;
    }
    putInReceiver(state, rr.id, news);
  }
}

/** A court hands the road to a receiver: the management goes, the dividend stops and the shares collapse. Mutates the state. */
export function putInReceiver(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const rr = worldOf(state).network.railroads.get(id)!;
  const wasMine = c.controller === PLAYER;
  c.receivership = RECEIVERSHIP_MONTHS;
  c.controller = BOARD;
  c.payout = 0;
  c.maintenance = 'normal';
  c.challenge = false;
  c.canvassed = false;
  delete c.milking;
  c.price = Math.max(2, Math.round(c.price * 0.4 * 8) / 8);
  // Whatever is building stays as it stands, the grading open and the contracts unpaid, until the court decides the road's fate.
  const standing = frozenWorks(state, id);
  news.push({ ...(wasMine ? { pop: 'receiver' as const } : {}), kind: 'finance', text: `The ${rr.name} cannot meet its ${floatingDebt(c) > 0 ? `floating debt of ${cur()}${Math.round(floatingDebt(c)).toLocaleString('en-US')}` : 'coupons'}. Its creditors go to court and a receiver takes over the line${wasMine ? ' from you' : ''}. The shares collapse.${standing ? ` Work stops where it stands on ${standing === 1 ? 'the one job' : `the ${standing} jobs`} under way, until the road is reorganised.` : ''}` });
}

function seasonNews(month: number): RailNews[] {
  // British canals and coasters run all year: only the harvest marks the seasons.
  if (isMania(eraOf()) && month !== 9) return [];
  if (month === 4) return [{ kind: 'season', text: 'Navigation opens on the lakes, the Erie Canal and the Hudson. Grain turns to the boats, and the railroads lose much of their through freight until winter.' }];
  if (month === 12) return [{ kind: 'season', text: 'Ice closes the canal and the Hudson. Through freight returns to the railroads for the winter.' }];
  if (month === 9) return [{ kind: 'season', text: 'The harvest is coming in. Grain shipments will build through the autumn.' }];
  return [];
}

function advance(state: RailGameState): void {
  state.month += 1;
  if (state.month > 12) {
    state.month = 1;
    state.year += 1;
  }
}

function roadShort(state: RailGameState, id: string): string {
  return worldOf(state).network.railroads.get(id)?.short ?? id;
}

/** The last year of play, or null for a game with no end. */
export function endYearOf(state: RailGameState): number | null {
  return state.sandbox ? state.sandbox.endYear : getRailScenario(state.scenarioId).endYear;
}

/** The January the player came to the Street. */
export function startYearOf(state: RailGameState): number {
  return state.sandbox?.startYear ?? getRailScenario(state.scenarioId).startYear;
}

/** The opening line on the roads already at work. */
function companiesAtWork(n: number): string {
  return n === 0 ? 'No railroad yet runs between New York and Chicago: the map is open.' : n === 1 ? 'One company works the lines between New York and Chicago.' : `${n} companies work the lines between New York and Chicago.`;
}

/** A random draw of a scenario's railroads, the same for the same seed. */
export function drawRoads(scenario: RailScenario, n: number, seed: number): string[] {
  const ids = scenario.railroads.map((r) => r.id);
  let h = seed >>> 0 || 1;
  for (let i = ids.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    const j = h % (i + 1);
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, Math.max(0, n));
}

/** The roads and barons a sandbox leaves out, and how far it moves the calendar. */
function sandboxWorld(scenario: RailScenario, opts: NewGameOptions | undefined, seed: number): Pick<Sandbox, 'shift' | 'closed' | 'absent' | 'volatility' | 'growth'> {
  const sb = opts?.sandbox;
  if (!sb) return {};
  const out: Pick<Sandbox, 'shift' | 'closed' | 'absent' | 'volatility' | 'growth'> = {};
  if (sb.growth === 'random') out.growth = 'random';
  if (sb.calendar !== undefined) {
    const shift = Math.min(CALENDAR_LAST, Math.max(CALENDAR_FIRST, Math.floor(sb.calendar))) - scenario.startYear;
    if (shift) out.shift = shift;
  }
  if (sb.rivals !== undefined) {
    // Heirs come and go with the men they follow.
    const chiefs = scenario.barons.filter((b) => !b.heirOf && b.id !== opts?.baron);
    const out_ = new Set(chiefs.slice(Math.max(0, Math.floor(sb.rivals))).map((b) => b.id));
    for (const b of scenario.barons) if (b.heirOf && out_.has(b.heirOf)) out_.add(b.id);
    if (out_.size) out.absent = [...out_];
  }
  if (sb.roadIds || (sb.roads !== undefined && sb.roads < scenario.railroads.length)) {
    // The roads of the baron you play are always there; past them, the roads drawn, down to none at all.
    const keep = new Set(sb.roadIds ?? drawRoads(scenario, Math.floor(sb.roads ?? 0), seed));
    for (const r of scenario.railroads) if (opts?.baron && r.baron === opts.baron) keep.add(r.id);
    const closed = scenario.railroads.filter((r) => !keep.has(r.id)).map((r) => r.id);
    if (closed.length) out.closed = closed;
  }
  if (sb.volatility !== undefined && sb.volatility !== 1) out.volatility = Math.min(4, Math.max(0.25, sb.volatility));
  return out;
}

export function newRailGame(scenarioId: string, seed: number, opts?: NewGameOptions): RailGameState {
  const base = getRailScenario(scenarioId);
  const rules = sandboxWorld(base, opts, seed);
  const world = Object.keys(rules).length ? { startYear: base.startYear, history: true, endYear: base.endYear, ...rules } : undefined;
  // The scenario as this game has it: fewer roads and barons, perhaps, and another calendar.
  const scenario = { ...worldOf({ scenarioId, sandbox: world }).scenario, startYear: base.startYear + (rules.shift ?? 0), endYear: base.endYear + (rules.shift ?? 0) };
  const climate = CLIMATES[opts?.sandbox?.economy ?? 'steady'] ?? CLIMATES.steady;
  let state: RailGameState = {
    // A baron's fortune is his scenario's; on a calendar of your own it is scaled to the money of the year.
    baronCash: Object.fromEntries(scenario.barons.map((b) => [b.id, roundFortune((b.cash ?? 0) * fortuneScale(base.startYear, scenario.startYear))])),
    scenarioId,
    seed,
    ...(world ? { sandbox: world } : {}),
    year: scenario.startYear - 1,
    month: 1,
    rngState: seed >>> 0,
    cash: roundFortune(scenario.startingCash * fortuneScale(base.startYear, scenario.startYear)),
    holdings: {},
    economy: 1,
    market: 1,
    costLevel: 1,
    companies: {},
    density: {},
    news: [],
    archive: [],
    worthHistory: [],
    finished: false,
    projects: [],
    built: [],
    legislatures: newLegislatures(),
    tariff: 'war',
    founded: [],
    nextId: 1,
    pools: [],
    raids: {},
    notoriety: 0,
    trend: null,
    creditCrunch: 0,
    events: [],
    ...(scenario.charters ? { charters: structuredClone(scenario.charters) } : {}),
  };
  scenario.railroads.forEach((rr, i) => {
    const shares = Math.round(rr.stock / PAR);
    const holder = rr.baron && scenario.barons.some((b) => b.id === rr.baron) ? rr.baron : BOARD;
    state.companies[rr.id] = {
      controller: holder,
      stakes: { [holder]: Math.round(shares * (rr.insiders ?? 0.1)) },
      condition: rr.condition ?? 0.7,
      maintenance: 'normal',
      payout: PAYOUT,
      meetingMonth: ((i * 5) % 12) + 1,
      challenge: false,
      canvassed: false,
      shares,
      price: PAR,
      priceHistory: [],
      dividend: 0,
      results: [],
      accounts: [],
      rateIndex: rr.rateIndex ?? 1,
      topFlows: [],
      treasury: Math.round(rr.stock * 0.03),
      bonds: rr.bonds,
      bondInterest: rr.bonds * BOND_INTEREST,
      constructionBonds: 0,
      invested: 0,
      receivership: 0,
    };
  });
  // A moved calendar opens on a country as big as it was that year: the roads' traffic and their debts with it.
  const era = rules.shift ? eraScale(isMania(scenarioId) ? 'gb' : 'us', base.startYear, scenario.startYear) : 1;
  if (era !== 1) {
    state.eraScale = era;
    for (const c of Object.values(state.companies)) {
      c.bonds = Math.round(c.bonds * era);
      c.bondInterest *= era;
      c.treasury = Math.round(c.treasury * era);
    }
  }
  // Run the year before the game so every company has a record to judge it by.
  const rng = new Rng(state.rngState);
  for (let m = 1; m <= 12; m++) {
    state.month = m;
    operate(state, rng);
    if (m === 6 || m === 12) closeHalf(state, []);
  }
  for (const c of Object.values(state.companies)) {
    c.price = Math.round(fairPrice(c, 1) * 8) / 8;
    c.priceHistory = [c.price];
  }
  capitaliseAtStart(state);
  state.year = scenario.startYear;
  state.month = 1;
  state.rngState = rng.state;
  initGrowth(state);
  const sb = opts?.sandbox;
  if (sb) {
    // Only a man of your own making can arrive late: a baron of history is at his desk from the first.
    const last = sb.endYear === null ? Infinity : sb.endYear ?? scenario.endYear;
    const startYear = opts?.baron ? scenario.startYear : Math.min(last - 1, Math.max(scenario.startYear, Math.floor(sb.startYear ?? scenario.startYear)));
    const endYear = sb.endYear === null ? null : Math.max(startYear + 1, Math.floor(sb.endYear ?? scenario.endYear));
    // The dated events of history belong to the scenario's own years.
    state.sandbox = { ...rules, startYear, history: sb.history !== false && !rules.shift, endYear };
    state.economy = climate.economy;
    state.market = climate.market;
    if (climate !== CLIMATES.steady) for (const c of Object.values(state.companies)) {
      c.price = Math.max(2, Math.round(fairPrice(c, state.market) * 8) / 8);
      c.priceHistory = [c.price];
    }
    state.news = [];
    // The barons play the years before you arrive.
    while (state.year < startYear) state = railStep(state, { type: 'endTurn' });
  }
  const scene = rules.shift ? 'The calendar is your own, and the roads are as the scenario found them.' : base.opening ?? 'The war is ending and the railroads are worn out from carrying it.';
  const late = state.year > scenario.startYear;
  const opening = late ? `January ${state.year}. The barons have had ${state.year - scenario.startYear} years' start on you.` : `January ${scenario.startYear}. ${scene}`;
  state.news = [{ kind: 'report', text: `January ${scenario.startYear}. ${scene} ${companiesAtWork(Object.keys(state.companies).length)} You have ${cur()}${Math.round(state.cash).toLocaleString('en-US')} and no railroad.` }];
  applyPlayer(state, scenario.barons, opts ?? {}, Math.max(scenario.startYear, state.year));
  state.difficulty = opts?.difficulty ?? 'executive';
  if (sb?.cash !== undefined && sb.cash > 0) state.cash = Math.floor(sb.cash);
  const bg = backgroundOf(state);
  if (late && !bg) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length)} You have ${cur()}${Math.round(state.cash).toLocaleString('en-US')} and no railroad.` }];
  else if (sb?.cash && !bg && !state.playingAs) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length)} You have ${cur()}${Math.round(state.cash).toLocaleString('en-US')} and no railroad.` }];
  if (bg) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length)} You are ${state.player!.name === 'You' ? '' : `${state.player!.name}, `}${/^[aeiou]/i.test(bg.label) ? 'an' : 'a'} ${bg.label.toLowerCase()}, with ${cur()}${Math.round(state.cash).toLocaleString('en-US')} in hand${bg.backed ? `, of which ${cur()}${bg.backed.toLocaleString('en-US')} belongs to ${bg.backers}` : ''}, and no railroad.` }];
  if (state.playingAs) {
    const mine = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER).map(([id]) => scenario.railroads.find((r) => r.id === id)?.short ?? id);
    state.news = [{ kind: 'report', text: `January ${scenario.startYear}. ${scene} You are ${state.player!.name}, with ${cur()}${Math.round(state.cash).toLocaleString('en-US')} in ready money${mine.length ? ` and the ${mine.join(' and the ')} in your hands` : ''}. History need not go the way it did.` }];
  }
  state.worthHistory = [railNetWorth(state)];
  keepWorthSnap(state, roadNames(state));
  return state;
}

/** How deep in railStep we are: moves made on your behalf inside another are booked by the outer one. */
let stepDepth = 0;

/** Railroads by their short names, for the books. */
function roadNames(state: RailGameState): (id: string) => string {
  const { network } = worldOf(state);
  return (id) => network.railroads.get(id)?.short ?? id;
}

export function railStep(state: RailGameState, action: RailAction): RailGameState {
  stepDepth++;
  try {
    const next = stepOnce(state, action);
    // Whatever moved, a sell order is never left for more than you hold.
    if (next !== state && next.orders?.some((o) => o.side !== 'buy')) trimSellOrders(next, next.news);
    // Overdrawn after a sale, with nothing left and no banker: the end.
    if (next !== state && action.type !== 'endTurn') checkRuin(next, next.news);
    // The month's end books itself as it goes; your own moves are booked here.
    if (next !== state && action.type !== 'endTurn' && stepDepth === 1) noteCash(next, actionCashLabel(action, roadNames(next)), next.cash - state.cash, state);
    return next;
  } finally {
    stepDepth--;
  }
}

function stepOnce(state: RailGameState, action: RailAction): RailGameState {
  if (state.finished && action.type !== 'playOn') return state;
  switch (action.type) {
    case 'buy': {
      const c = state.companies[action.railroad];
      const n = Math.floor(action.shares);
      if (!c || n <= 0 || n > publicShares(state, action.railroad) || state.railShorts?.[action.railroad]) return state;
      const cost = buyCost(c, n) * (1 - tradeEdge(state));
      const terms = action.margin ? marginBuy(state, action.railroad, cost) : cost > state.cash ? 'short' : { cash: cost, loan: 0 };
      if (!action.margin) {
        if (terms === 'short') return state;
        const next = structuredClone(state);
        buyShares(next, action.railroad, n);
        return next;
      }
      if (typeof terms === 'string') return state;
      const next = structuredClone(state);
      next.cash -= terms.cash;
      if (terms.loan > 0) next.marginLoan = marginLoan(next) + terms.loan;
      next.holdings[action.railroad] = (next.holdings[action.railroad] ?? 0) + n;
      recordDeal(next, { side: 'buy', id: action.railroad, qty: n, amount: cost, ...(terms.loan > 0 ? { margin: true } : {}) });
      const nc = next.companies[action.railroad]!;
      nc.price = Math.round(fillPrice(c, n, 'buy') * 8) / 8;
      return next;
    }
    case 'sell': {
      const c = state.companies[action.railroad];
      const held = state.holdings[action.railroad] ?? 0;
      const n = Math.min(Math.floor(action.shares), held);
      if (!c || n <= 0) return state;
      const next = structuredClone(state);
      sellShares(next, action.railroad, n);
      return next;
    }
    case 'buyItem': {
      if (itemProblem(state, action.item)) return state;
      const next = structuredClone(state);
      buyItem(next, action.item, worldOf(next).network.cities.get(next.personal!.home)?.name ?? 'town');
      return next;
    }
    case 'sellItem': {
      if (!state.personal?.owned[action.item]) return state;
      const next = structuredClone(state);
      sellItem(next, action.item);
      return next;
    }
    case 'charity': {
      if (charityProblem(state)) return state;
      const next = structuredClone(state);
      giveCharity(next);
      return next;
    }
    case 'marry': {
      if (marryProblem(state, action.match)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      propose(next, action.match, rng);
      next.rngState = rng.state;
      return next;
    }
    case 'moveHome': {
      const p = state.personal;
      if (!p || p.home === action.city || state.cash < MOVE_COST || !worldOf(state).network.cities.has(action.city)) return state;
      const next = structuredClone(state);
      next.cash -= MOVE_COST;
      next.personal!.home = action.city;
      return next;
    }
    case 'repayMargin': {
      if (marginLoan(state) <= 0 || state.cash <= 0) return state;
      const next = structuredClone(state);
      repayMargin(next, action.amount);
      return next;
    }
    case 'stand': {
      if (!canStand(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= STAND_COST;
      next.companies[action.railroad]!.challenge = true;
      return next;
    }
    case 'canvass': {
      if (!canCanvass(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= canvassCost(state, action.railroad);
      next.companies[action.railroad]!.canvassed = true;
      return next;
    }
    case 'takeControl': {
      if (!canTakeControl(state, action.railroad)) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      const { scenario } = worldOf(state);
      const rr = scenario.railroads.find((r) => r.id === action.railroad)!;
      next.news.push({ pop: 'won', kind: 'control', text: `With a majority of the shares you call a special meeting of the ${rr.name} and take the chair from ${controllerName(scenario, c.controller)}.` });
      c.controller = PLAYER;
      c.challenge = false;
      c.canvassed = false;
      return next;
    }
    case 'setRates':
    case 'setMaintenance':
    case 'setPayout': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.type === 'setRates') nc.rateIndex = Math.min(RATE_RANGE.max, rateCap(state, action.railroad), Math.max(RATE_RANGE.min, action.index));
      if (action.type === 'setMaintenance') nc.maintenance = action.policy;
      if (action.type === 'setPayout') nc.payout = Math.min(1, Math.max(0, action.payout));
      noteOverrule(next, action.railroad, action.type === 'setRates' ? 'rates' : action.type === 'setMaintenance' ? 'maintenance' : 'payout');
      return next;
    }
    case 'setLever': {
      if (!canManage(state, action.railroad) || !leverValueOk(action.lever, action.value)) return state;
      // No one tells a hired president how much to spend on business.
      const pres = state.companies[action.railroad]!.execs?.president;
      if (action.lever === 'business' && pres && !pres.self) return state;
      const next = structuredClone(state);
      setLeverValue(next, action.railroad, action.lever, action.value);
      noteOverrule(next, action.railroad, action.lever);
      return next;
    }
    case 'setLabor': {
      if (!canManage(state, action.railroad) || laborPolicyProblem(state, action.railroad, action.policy)) return state;
      const next = structuredClone(state);
      setLaborPolicy(next.companies[action.railroad]!, action.policy);
      return next;
    }
    case 'setStock':
    case 'setSafety': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.type === 'setStock') nc.stock = action.stock;
      else nc.safety = action.safety;
      noteOverrule(next, action.railroad, action.type === 'setStock' ? 'stock' : 'safety');
      return next;
    }
    case 'hire': {
      if (!canManage(state, action.railroad) || !POSTS.includes(action.post)) return state;
      const e = candidates(state, action.railroad, action.post)[action.candidate];
      if (!e || state.companies[action.railroad]!.execs?.[action.post]) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      nc.execs = { ...nc.execs, [action.post]: e };
      nc.overrides = (nc.overrides ?? []).filter((l) => !POST_LEVERS[action.post].includes(l));
      next.news.push({ kind: 'control', text: `${e.name} takes office as ${POST_LABEL[action.post].toLowerCase()} of the ${worldOf(state).network.railroads.get(action.railroad)!.short}, at ${cur()}${e.salary.toLocaleString('en-US')} a year.` });
      return next;
    }
    case 'fire': {
      const e = state.companies[action.railroad]?.execs?.[action.post];
      if (!e || !canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (!e.self) nc.treasury -= e.salary * SEVERANCE;
      delete nc.execs![action.post];
      nc.overrides = (nc.overrides ?? []).filter((l) => !POST_LEVERS[action.post].includes(l));
      if (e.self) refreshSelf(next);
      return next;
    }
    case 'boardHire': {
      if (!canManage(state, action.railroad) || !BRIEFS.includes(action.brief)) return state;
      const next = structuredClone(state);
      const short = worldOf(state).network.railroads.get(action.railroad)?.short ?? action.railroad;
      return railBoardHire(next, action.railroad, short, action.brief, next.news) ? next : state;
    }
    case 'takePost': {
      if (takePostProblem(state, action.railroad, action.post)) return state;
      const next = structuredClone(state);
      takePost(next, action.railroad, action.post);
      next.news.push({ kind: 'control', text: `You name yourself ${POST_LABEL[action.post].toLowerCase()} of the ${worldOf(state).network.railroads.get(action.railroad)!.short}.` });
      return next;
    }
    case 'handBack': {
      const c = state.companies[action.railroad];
      if (!c || !canManage(state, action.railroad) || !(c.overrides ?? []).includes(action.lever)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      nc.overrides = nc.overrides!.filter((l) => l !== action.lever);
      return next;
    }
    case 'charter': {
      if (!canManage(state, action.railroad)) return state;
      const { network } = worldOf(state);
      const rr = network.railroads.get(action.railroad)!;
      if (surveyProblem(network, rr, state.projects, action.from, action.to, state.year)) return state;
      const spec = { ...DEFAULT_SPEC, ...action.spec };
      if (specProblem(spec, state.year)) return state;
      if (spec.contractor === 'shell' && !shellActive(state)) return state;
      if (payMix(spec).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const s0 = survey(network, action.from, action.to, spec, state.year)!;
      const ends = [action.from, action.to].map((c) => network.cities.get(c)?.state ?? '');
      const s = { ...s0, cost: Math.round((s0.cost * constructionFactor(state.companies[action.railroad]!) * buildCostTrait(state) * rightOfWayFactor(state, ends) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000 };
      const next = structuredClone(state);
      const states = chartersNeeded(state, action.railroad, action.from, action.to);
      next.companies[action.railroad]!.treasury -= CHARTER_COST * states.length;
      next.projects.push({
        id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: action.from, to: action.to, miles: s.miles, cost: s.cost, spent: 0,
        ...(s.months > Math.ceil(s.miles / buildPace(spec)) ? { months: s.months } : {}),
        stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, spec, ...(states.length ? { states } : {}), ...(action.hold ? { held: true } : {}),
      });
      return next;
    }
    case 'charterSpur': {
      if (!canManage(state, action.railroad)) return state;
      const { network } = worldOf(state);
      const rr = network.railroads.get(action.railroad)!;
      if (spurProblem(network, rr, state.projects, action.to, state.year)) return state;
      const spec = { ...DEFAULT_SPEC, ...action.spec };
      if (specProblem(spec, state.year)) return state;
      if (spec.contractor === 'shell' && !shellActive(state)) return state;
      if (payMix(spec).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const s0 = surveySpur(network, rr, action.to, spec, state.year)!;
      const ends = [s0.from, action.to].map((c) => network.cities.get(c)?.state ?? '');
      const s = { ...s0, cost: Math.round((s0.cost * constructionFactor(state.companies[action.railroad]!) * buildCostTrait(state) * rightOfWayFactor(state, ends) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000 };
      const next = structuredClone(state);
      const states = chartersNeeded(state, action.railroad, s0.from, action.to);
      next.companies[action.railroad]!.treasury -= CHARTER_COST * states.length;
      next.projects.push({
        id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: s0.from, to: action.to, miles: s.miles, cost: s.cost, spent: 0,
        ...(s.months > Math.ceil(s.miles / buildPace(spec)) ? { months: s.months } : {}),
        stage: states.length ? 'charter' : 'building', monthsLeft: states.length ? CHARTER_MONTHS : 0, spec, junction: s0.junction,
        ...(states.length ? { states } : {}), ...(action.hold ? { held: true } : {}),
      });
      return next;
    }
    case 'charterRoute': {
      if (routeProblem(state, action.railroad, action.stops)) return state;
      let next = state;
      const paid = new Set<string>();
      for (let k = 1; k < action.stops.length; k++) {
        const from = action.stops[k - 1]!;
        const to = action.stops[k]!;
        const states = chartersNeeded(next, action.railroad, from, to);
        const after = railStep(next, { type: 'charter', railroad: action.railroad, from, to, spec: action.spec, hold: action.hold });
        if (after === next) return state;
        // A legislature charters the whole line once, however many legs cross its state.
        const again = states.filter((st) => paid.has(st)).length;
        for (const st of states) paid.add(st);
        if (again > 0) after.companies[action.railroad]!.treasury += CHARTER_COST * again;
        next = after;
      }
      return next;
    }
    case 'startProject': {
      const p = state.projects.find((q) => q.id === action.project);
      if (!p?.held || !canManage(state, p.railroad)) return state;
      const next = structuredClone(state);
      delete next.projects.find((q) => q.id === action.project)!.held;
      return next;
    }
    case 'workOfficial': {
      if (officialProblem(state, action.project, action.official, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      workOfficial(next, action.project, action.official, action.move, next.news, rng);
      next.rngState = rng.state;
      return next;
    }
    case 'quashWarrant': {
      if (quashProblem(state, action.state)) return state;
      const next = structuredClone(state);
      quash(next, action.state, next.news);
      return next;
    }
    case 'campaign': {
      if (!(CAMPAIGN_TIERS as readonly number[]).includes(action.share) || campaignProblem(state, action.legislature, action.share)) return state;
      const next = structuredClone(state);
      campaign(next, action.legislature, action.share, next.news);
      return next;
    }
    case 'playOn': {
      if (!state.finished || state.shot || state.fled || state.ruined) return state;
      const next = structuredClone(state);
      next.finished = false;
      next.continued = true;
      advance(next);
      next.news = [{ kind: 'report', text: `You are not done yet. The ${next.year} season opens with you still at your desk.` }, ...seasonNews(next.month)];
      return next;
    }
    case 'payJudgment': {
      if (payProblem(state, action.index, !!action.sell)) return state;
      const next = structuredClone(state);
      payJudgment(next, action.index, !!action.sell, next.news);
      return next;
    }
    case 'refuseJudgment': {
      const j = state.legal?.judgments?.[action.index];
      if (!j || j.contempt) return state;
      const next = structuredClone(state);
      refuseJudgment(next, action.index, next.news);
      return next;
    }
    case 'hireGuards': {
      if (!!state.legal?.guards === action.on) return state;
      const next = structuredClone(state);
      (next.legal ??= { suits: [], warrants: [] }).guards = action.on;
      return next;
    }
    case 'lobbyBudget': {
      if (!(action.tier in BUDGETS) || !state.lobbyHire || budgetMonthly(state) === BUDGETS[action.tier].monthly) return state;
      const { lobbySpend: _, ...rest } = state;
      return { ...rest, lobbyBudget: action.tier };
    }
    case 'lobbySpend': {
      if (!state.lobbyHire || !Number.isFinite(action.amount)) return state;
      const amount = Math.max(0, Math.min(LOBBY_SPEND_MAX, Math.round(action.amount)));
      if (budgetMonthly(state) === amount) return state;
      return { ...state, lobbySpend: amount, lobbyBudget: tierAt(amount) };
    }
    case 'lobbyPreset': {
      if (!(action.preset in PRESETS) || (state.lobbyPresets ?? []).includes(action.preset) === action.on) return state;
      const next = structuredClone(state);
      setPreset(next, action.preset, action.on);
      return next;
    }
    case 'lobbyTarget': {
      if (!bodies().includes(action.body) || isTarget(state, action.body) === action.on) return state;
      return { ...state, lobbyManual: { ...state.lobbyManual, [action.body]: action.on } };
    }
    case 'lobbyOrder': {
      const o: ProjectOrder = { kind: action.kind, state: action.state, ...(action.project ? { project: action.project } : {}), ...(action.bill ? { bill: action.bill } : {}), ...(action.side ? { side: action.side } : {}) };
      if (projectProblem(state, o)) return state;
      const next = structuredClone(state);
      placeProject(next, o);
      return next;
    }
    case 'hireLobbyist': {
      if (action.id !== null && !(action.id in LOBBYISTS)) return state;
      if (action.id === (state.lobbyHire ?? null)) return state;
      const next = structuredClone(state);
      if (action.id) {
        const fresh = !next.lobbyHire;
        next.lobbyHire = action.id;
        if (fresh && !next.lobbyPresets && !next.lobbyManual) next.lobbyPresets = ['chartered', 'pending'];
        next.lobbyBudget ??= 'modest';
      } else {
        delete next.lobbyHire;
        next.lobbyBudget = 'none';
        delete next.lobbySpend;
      }
      return next;
    }
    case 'buyLegislature': {
      const next = structuredClone(state);
      if (!applyPolitics(next, 'buy', action.legislature)) return state;
      return next;
    }
    case 'federal': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || federalProblem(state, action.bill, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      federalMove(next, action.bill, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'stateBill': {
      if ((action.side !== 1 && action.side !== -1) || !(action.move in MOVES) || stateMoveProblem(state, action.body, action.move)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      stateMove(next, action.body, action.move, action.side, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'runForOffice': {
      if (runProblem(state, action.kind, action.body)) return state;
      const next = structuredClone(state);
      run(next, action.kind, action.body, next.news);
      return next;
    }
    case 'boss': {
      if (action.retain ? retainProblem(state, action.id) : !state.bosses?.mine[action.id]) return state;
      const next = structuredClone(state);
      if (action.retain) retainBoss(next, action.id, next.news);
      else dropBoss(next, action.id, next.news);
      return next;
    }
    case 'backRace': {
      if (raceProblem(state, action.index)) return state;
      const next = structuredClone(state);
      backRace(next, action.index, next.news);
      return next;
    }
    case 'favour': {
      if (!state.favours?.asks.some((a) => a.id === action.id) || (action.grant && grantProblem(state, action.id))) return state;
      const next = structuredClone(state);
      if (action.grant) {
        const rng = new Rng(next.rngState);
        grantFavour(next, action.id, rng, next.news);
        next.rngState = rng.state;
      } else refuseFavour(next, action.id);
      return next;
    }
    case 'lease': {
      if (leaseProblem(state, action.lessee, action.lessor)) return state;
      const next = structuredClone(state);
      signLease(next, action.lessee, action.lessor, next.news);
      return next;
    }
    case 'surrenderLease': {
      if (surrenderProblem(state, action.lessor)) return state;
      const next = structuredClone(state);
      surrenderLease(next, action.lessor, next.news);
      return next;
    }
    case 'introduceBill': {
      if (introduceProblem(state, action.body, action.bill, action.repeal, action.railroad)) return state;
      const next = structuredClone(state);
      introduceBill(next, action.body, action.bill, action.repeal, next.news, action.railroad);
      return next;
    }
    case 'addStop': {
      if (!canManage(state, action.railroad) || stopProblem(state, action.railroad, action.from, action.to, action.village)) return state;
      const option = stopOptions(state, action.railroad, action.from, action.to).find((o) => o.town.name === action.village)!;
      const seg = divisionOf(state, action.railroad, action.from, action.to)!;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      const cost = Math.round((option.cost * termsFactor(terms)) / 1000) * 1000;
      const spec: BuildSpec = { ...DEFAULT_SPEC, contractor: terms.contractor, ...(terms.markup ? { markup: terms.markup } : {}), ...(terms.mix ? { mix: terms.mix } : {}) };
      next.projects.push({ id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: seg.from, to: seg.to, miles: option.feeder, cost, spent: 0, stage: 'building', monthsLeft: 0, spec, upgrade: 'stop', stop: action.village, months: option.months });
      return next;
    }
    case 'upgrade': {
      if (action.kind === 'stop') return state;
      if (!canManage(state, action.railroad) || upgradeProblem(state, action.railroad, action.from, action.to, action.kind)) return state;
      const next = structuredClone(state);
      const seg = worldOf(state).network.railroads.get(action.railroad)!.segments.find((s) => (s.from === action.from && s.to === action.to) || (s.from === action.to && s.to === action.from))!;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const cost = Math.round((upgradeQuote(state, action.railroad, action.from, action.to, action.kind) * termsFactor(terms)) / 1000) * 1000;
      const spec: BuildSpec = { ...DEFAULT_SPEC, double: action.kind === 'double', contractor: terms.contractor, ...(terms.markup ? { markup: terms.markup } : {}), ...(terms.mix ? { mix: terms.mix } : {}) };
      next.projects.push({ id: `p${next.nextId++}`, railroad: action.railroad, owner: PLAYER, from: seg.from, to: seg.to, miles: seg.miles, cost, spent: 0, stage: 'building', monthsLeft: 0, spec, upgrade: action.kind });
      return next;
    }
    case 'orderWork': {
      if (!canManage(state, action.railroad) || workProblem(state, action.railroad, action.city, action.kind)) return state;
      if (action.markup !== undefined && (!shellActive(state) || !(action.markup in SHELL_MARKUPS))) return state;
      const next = structuredClone(state);
      orderWork(next, action.railroad, action.city, action.kind, next.news, action.markup);
      return next;
    }
    case 'regauge': {
      const terms = contractTermsOf(state, action);
      if (!terms || regaugeProblem(state, action.railroad, action.gauge, terms.markup)) return state;
      if (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0) return state;
      const next = structuredClone(state);
      orderRegauge(next, action.railroad, action.gauge, terms, next.news);
      return next;
    }
    case 'hireBroker': {
      if (!(action.house in BROKERS) || hireBrokerProblem(state, action.house, action.amount) || setBrokerProblem({ ...state, broker: {} as BrokerAccount }, action.risk, action.monthly)) return state;
      const next = structuredClone(state);
      hireBroker(next, action.house, action.amount, action.risk, action.monthly, next.news);
      return next;
    }
    case 'brokerDeposit': {
      if (depositProblem(state, action.amount)) return state;
      const next = structuredClone(state);
      deposit(next, action.amount);
      return next;
    }
    case 'brokerWithdraw': {
      if (withdrawProblem(state, action.amount)) return state;
      const next = structuredClone(state);
      withdraw(next, action.amount);
      return next;
    }
    case 'brokerSet': {
      if (setBrokerProblem(state, action.risk, action.monthly)) return state;
      const next = structuredClone(state);
      next.broker!.risk = action.risk;
      next.broker!.monthly = Math.round(action.monthly);
      return next;
    }
    case 'brokerClose': {
      if (!state.broker || state.broker.frozen) return state;
      const next = structuredClone(state);
      closeBroker(next, next.news);
      return next;
    }
    case 'shellHire': {
      const s = state.shell;
      if (!s || s.exposed || !SHELL_ROLES.includes(action.role)) return state;
      const o = shellCandidates(state, action.role)[action.pick];
      if (!o || s.officers?.[action.role]?.name === o.name) return state;
      const next = structuredClone(state);
      (next.shell!.officers ??= {})[action.role] = o;
      next.news.push({ kind: 'personal', text: `${o.name} becomes ${ROLE_LABEL[action.role].toLowerCase()} of ${s.name}, at ${cur()}${o.salary.toLocaleString('en-US')} a month.` });
      return next;
    }
    case 'shellFire': {
      if (!state.shell?.officers?.[action.role]) return state;
      const next = structuredClone(state);
      delete next.shell!.officers![action.role];
      return next;
    }
    case 'shellAllot': {
      if (!shellActive(state) || !ALLOTS.includes(action.share)) return state;
      const next = structuredClone(state);
      next.shell!.allot = action.share;
      return next;
    }
    case 'shellSell': {
      if (shellSellProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      shellSell(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'retireBonds': {
      if (!canManage(state, action.railroad) || retireProblem(state.companies[action.railroad]!, action.issue, action.amount)) return state;
      const next = structuredClone(state);
      next.cash += directorRepaid(next.companies[action.railroad]!, action.issue, action.amount, RETIRE_PREMIUM);
      retireBonds(next.companies[action.railroad]!, action.issue, action.amount);
      next.news.push({ kind: 'finance', text: `The ${worldOf(next).network.railroads.get(action.railroad)!.short} calls in ${cur()}${Math.round(action.amount).toLocaleString('en-US')} of its bonds at ${Math.round(RETIRE_PREMIUM * 100)}% over par.` });
      return next;
    }
    case 'exchangeWeek': {
      if (state.finished || action.week <= (state.exchange?.week ?? 0)) return state;
      const next = structuredClone(state);
      exchangeWeek(next, action.week);
      // The broker looks at his book at the new prices.
      runOrders(next, next.news);
      return next;
    }
    case 'placeOrder': {
      if (orderProblem(state, action.order)) return state;
      const next = structuredClone(state);
      placeOrder(next, action.order);
      return next;
    }
    case 'cancelOrder': {
      if (!state.orders?.some((o) => o.id === action.id)) return state;
      const next = structuredClone(state);
      cancelOrder(next, action.id);
      return next;
    }
    case 'sellShort': {
      if (shortProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      sellShort(next, action.id, action.lots, next.news);
      return next;
    }
    case 'coverShort': {
      if (state.finished || shortCoverProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      coverShort(next, action.id, action.lots, next.news);
      return next;
    }
    case 'tradeAsset': {
      if (state.finished || assetProblem(state, action.id, action.lots)) return state;
      const next = structuredClone(state);
      tradeAsset(next, action.id, action.lots, next.news);
      return next;
    }
    case 'absorb': {
      if (mergerProblem(state, action.buyer, action.target, action.payment) || consentPending(state, action.target) || consentPending(state, action.buyer)) return state;
      const next = structuredClone(state);
      if (!askConsent(next, action.buyer, action.target, mixOf(action.payment), action.name, next.news)) absorb(next, action.buyer, action.target, action.payment, next.news, action.name);
      return next;
    }
    case 'stayOut': {
      const next = structuredClone(state);
      return setStayOut(next, action.consolidation, action.railroad, action.out) ? next : state;
    }
    case 'fundWork': {
      if (!canManage(state, action.railroad) || !askFor(state, action.railroad, action.city, action.kind) || workProblem(state, action.railroad, action.city, action.kind)) return state;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      fundAsk(next, action.railroad, action.city, action.kind, next.news, terms);
      return next;
    }
    case 'buildCrossing': {
      if (crossingProblem(state, action.railroad, action.from, action.to, action.river, action.bridge, action.repair)) return state;
      const terms = contractTermsOf(state, action);
      if (!terms || (payMix(terms).stock > 0 && state.companies[action.railroad]!.shares === 0)) return state;
      const next = structuredClone(state);
      orderCrossing(next, action.railroad, action.from, action.to, action.river, action.bridge, terms, next.news, { repair: action.repair });
      return next;
    }
    case 'deferCrossing': {
      if (!bridgeAskFor(state, action.railroad, action.from, action.to, action.river)) return state;
      const next = structuredClone(state);
      deferCrossing(next, action.railroad, action.from, action.to, action.river);
      return next;
    }
    case 'cancelCrossing': {
      const w = state.bridgeWorks?.find((x) => x.id === action.id);
      if (!w || w.owner || !canManage(state, w.railroad)) return state;
      const next = structuredClone(state);
      next.bridgeWorks = next.bridgeWorks!.filter((x) => x.id !== action.id);
      return next;
    }
    case 'deferWork': {
      if (!askFor(state, action.railroad, action.city, action.kind)) return state;
      const next = structuredClone(state);
      deferAsk(next, action.railroad, action.city, action.kind);
      return next;
    }
    case 'cancelWork': {
      if (!state.works?.some((w) => w.id === action.id)) return state;
      const next = structuredClone(state);
      next.works = next.works!.filter((w) => w.id !== action.id);
      return next;
    }
    case 'organizeShell': {
      if (shellProblem(state, action.name)) return state;
      const next = structuredClone(state);
      const strikes = strikesOf(state);
      next.cash -= shellCost(state);
      if (next.shell) (next.pastShells ??= []).push(next.shell);
      next.shell = { name: action.name.trim().slice(0, 48), founded: state.year, profits: 0, skimmed: {}, exposure: 0, congress: false, ...(strikes ? { strikes } : {}) };
      return next;
    }
    case 'foundWorks': {
      const next = structuredClone(state);
      return foundWorks(next, worldOf(next).network, action.kind, action.city, action.name) ? next : state;
    }
    case 'setOfficerCut': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const nc = next.companies[action.railroad]!;
      if (action.on) nc.officerCut = true;
      else {
        delete nc.officerCut;
        delete nc.cutUnpaid;
      }
      return next;
    }
    case 'hireCorpOfficer': {
      const next = structuredClone(state);
      return hireCorp(next, action.kind, action.id, action.post, action.candidate) ? next : state;
    }
    case 'fireCorpOfficer': {
      const next = structuredClone(state);
      return fireCorp(next, action.kind, action.id, action.post) ? next : state;
    }
    case 'corpBoardHire': {
      if (!BRIEFS.includes(action.brief)) return state;
      const next = structuredClone(state);
      return corpBoardHire(next, action.kind, action.id, action.brief, next.news) ? next : state;
    }
    case 'worksLevers': {
      const next = structuredClone(state);
      return setLevers(next, action.id, action) ? next : state;
    }
    case 'expandWorks': {
      const next = structuredClone(state);
      return expandWorks(next, action.id, worldOf(next).network) ? next : state;
    }
    case 'worksBonds': {
      const next = structuredClone(state);
      return issueWorksBonds(next, action.id, action.amount, action.years, next.news) ? next : state;
    }
    case 'retireWorksBonds': {
      const next = structuredClone(state);
      return retireWorksBonds(next, action.id, action.bond) ? next : state;
    }
    case 'worksContract': {
      const next = structuredClone(state);
      return signContract(next, action.id, { railroad: action.railroad, tons: action.tons, price: action.price, years: action.years }, next.news) ? next : state;
    }
    case 'breakWorksContract': {
      const next = structuredClone(state);
      return breakContract(next, action.id, action.contract, next.news) ? next : state;
    }
    case 'sellWorks': {
      if (!state.industries?.some((w) => w.id === action.id) || sellProblem(state, action.id)) return state;
      const next = structuredClone(state);
      sellWorks(next, action.id);
      return next;
    }
    case 'foundLine': {
      const next = structuredClone(state);
      return foundLine(next, worldOf(next).network, action) ? next : state;
    }
    case 'orderVessel': {
      const next = structuredClone(state);
      return orderVessel(next, action.id, action.cls, worldOf(next).network) ? next : state;
    }
    case 'sellVessel': {
      const next = structuredClone(state);
      return sellVessel(next, action.id, action.vessel) ? next : state;
    }
    case 'lineCalls': {
      const next = structuredClone(state);
      return setCalls(next, worldOf(next).network, action.id, action.calls) ? next : state;
    }
    case 'lineLevers': {
      const next = structuredClone(state);
      return setLineLevers(next, action.id, action) ? next : state;
    }
    case 'linePayIn': {
      const next = structuredClone(state);
      return payIn(next, action.id, action.amount) ? next : state;
    }
    case 'lineBonds': {
      const next = structuredClone(state);
      return issueLineBonds(next, action.id, action.amount, action.years) ? next : state;
    }
    case 'retireLineBonds': {
      const next = structuredClone(state);
      return retireLineBonds(next, action.id, action.bond) ? next : state;
    }
    case 'sellLine': {
      if (sellLineProblem(state, action.id)) return state;
      const next = structuredClone(state);
      sellLine(next, action.id);
      return next;
    }
    case 'survey': {
      const next = structuredClone(state);
      return surveyTown(next, action.city, next.news) === false ? state : next;
    }
    case 'buyRivalWorks': {
      const next = structuredClone(state);
      return buyRivalWorks(next, action.id, next.news) ? next : state;
    }
    case 'buyLots': {
      const next = structuredClone(state);
      return buyLots(next, action.city, action.amount) ? next : state;
    }
    case 'sellLots': {
      if (!state.lots?.some((h) => h.city === action.city)) return state;
      const next = structuredClone(state);
      sellLots(next, action.city);
      return next;
    }
    case 'shellCongress': {
      if (congressProblem(state)) return state;
      const next = structuredClone(state);
      next.cash -= CONGRESS_COST;
      next.shell!.congress = true;
      return next;
    }
    case 'halt': {
      const p = state.projects.find((x) => x.id === action.project);
      if (!p || !canManage(state, p.railroad)) return state;
      const next = structuredClone(state);
      next.projects = next.projects.filter((x) => x.id !== action.project);
      if (!next.projects.some((x) => x.railroad === p.railroad)) next.companies[p.railroad]!.constructionBonds = 0;
      return next;
    }
    case 'answerMergerOffer': {
      if (offerProblem(state, action.id)) return state;
      const next = structuredClone(state);
      answerOffer(next, action.id, action.accept, next.news);
      return next;
    }
    case 'borrowPrivately': {
      if (!canManage(state, action.railroad)) return state;
      const amount = Math.round(action.amount);
      const asked = Math.round(action.asked ?? amount);
      if (privateLoanProblem(state, action.railroad, action.lender, amount, asked)) return state;
      const next = structuredClone(state);
      const offer = privateOffers(next, action.railroad, asked).find((o) => o.lender === action.lender)!;
      borrowPrivately(next, action.railroad, offer, amount, next.news);
      return next;
    }
    case 'lendToRoad': {
      const terms = { amount: Math.round(action.amount), rate: action.rate, commission: action.commission, months: action.months };
      if (directorLoanProblem(state, action.railroad, terms)) return state;
      const next = structuredClone(state);
      lendToRoad(next, action.railroad, terms, next.news);
      return next;
    }
    case 'issueBonds': {
      if (!canManage(state, action.railroad)) return state;
      const amount = Math.round(action.amount);
      const bank = action.bank ? bankById(action.bank) : undefined;
      if (action.bank && !bank) return state;
      const inputs = bondInputs(state, action.railroad, amount);
      const offer = bank ? (inputs ? bankOffer(bank, inputs, state.year, state.month) : null) : bondTerms(state, action.railroad, amount);
      if (!offer) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.treasury += amount * (1 - (bank ? bank.commission : BOND_COMMISSION));
      c.bonds += amount;
      c.bondInterest += amount * offer.rate;
      if (offer.security === 'construction') c.constructionBonds += amount;
      if (bank) (c.issues ??= []).push({ bank: bank.id, amount, rate: offer.rate, year: state.year + bank.term, month: state.month, sinking: bank.sinking });
      next.news.push({ kind: 'finance', railroad: action.railroad, text: `The ${roadShort(next, action.railroad)} sells ${cur()}${amount.toLocaleString('en-US')} of bonds at ${(offer.rate * 100).toFixed(1)}%${bank ? ` through ${bank.name}` : ''}${offer.security === 'construction' ? ', secured on the line now building' : ''}.` });
      return next;
    }
    case 'buyIn': {
      const n = Math.floor(action.shares);
      if (!canManage(state, action.railroad) || buyInProblem(state, action.railroad, n)) return state;
      const next = structuredClone(state);
      buyIn(next, action.railroad, n, roadShort(next, action.railroad), next.news);
      return next;
    }
    case 'resellTreasury': {
      const n = Math.floor(action.shares);
      if (!canManage(state, action.railroad) || resaleProblem(state, action.railroad, n)) return state;
      const next = structuredClone(state);
      resell(next, action.railroad, n, roadShort(next, action.railroad), next.news);
      return next;
    }
    case 'issueStock': {
      if (!canManage(state, action.railroad)) return state;
      const c0 = state.companies[action.railroad]!;
      const n = Math.floor(action.shares);
      if (n <= 0 || n > c0.shares * MAX_STOCK_ISSUE || c0.price < 10) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.treasury += n * c.price * STOCK_ISSUE_DISCOUNT;
      // The new shares go to the public; the extra supply weighs on the price.
      const raised = n * c.price * STOCK_ISSUE_DISCOUNT;
      c.price = Math.max(2, Math.round(c.price * (1 - (0.25 * n) / c.shares) * 8) / 8);
      c.shares += n;
      next.news.push({ kind: 'finance', railroad: action.railroad, text: `The ${roadShort(next, action.railroad)} issues ${n.toLocaleString('en-US')} new shares to the public and takes in ${cur()}${Math.round(raised).toLocaleString('en-US')}. There are now ${c.shares.toLocaleString('en-US')} shares outstanding.` });
      return next;
    }
    case 'found': {
      const capital = Math.floor(action.capital / PAR) * PAR;
      const offered = Math.max(0, Math.floor(action.publicShares ?? 0));
      if (foundingProblem(state, action.name, capital, offered)) return state;
      const reserve = action.reserve ?? 0;
      if (!(reserve >= 0 && reserve <= MAX_RESERVE)) return state;
      const next = structuredClone(state);
      const id = `own-${next.nextId++}`;
      const name = action.name.trim().slice(0, 48);
      const base = getRailScenario(state.scenarioId);
      next.founded.push({
        id, name, short: shortName(name), gauge: 'standard', chartered: state.year, control: 'Founded by you', stock: capital, bonds: 0,
        insiders: 0, condition: 1, segments: [], blurb: `A company you chartered in ${MONTH_NAMES[state.month - 1]} ${state.year}, with ${cur()}${capital.toLocaleString('en-US')} of your own money.`,
      });
      const mine = capital / PAR;
      const shares = mine + offered;
      const raised = subscriptionProceeds(state, offered);
      next.cash -= capital;
      next.holdings[id] = mine;
      // Your own subscription is a purchase at par, so the Holdings show the gain on it.
      const paid = { side: 'buy' as const, id, qty: mine, amount: capital };
      next.companies[id] = {
        shares, price: PAR, priceHistory: [PAR], dividend: 0, results: [], accounts: [],
        rateIndex: Math.pow(YEARLY_RATE_DRIFT, state.year - base.startYear), topFlows: [],
        controller: PLAYER, stakes: {}, condition: 1, maintenance: 'normal', payout: 0, meetingMonth: state.month,
        challenge: false, canvassed: false, treasury: capital + raised, bonds: 0, bondInterest: 0, constructionBonds: 0, invested: 0, receivership: 0, founded: true, floated: state.market,
        tech: newTech(state.year),
      };
      next.founded.at(-1)!.stock = shares * PAR;
      if (mine > 0) recordDeal(next, paid);
      const reserved = reservedShares(shares, reserve);
      if (reserved > 0) next.companies[id]!.treasuryStock = reserved;
      if (action.home && LEGISLATURES[action.home] && action.home !== CONGRESS) (next.charters ??= {})[id] = [action.home];
      next.news.push({ kind: 'building', text: `You charter the ${name}${action.home ? ` in ${action.home}` : ''} with ${cur()}${capital.toLocaleString('en-US')} of your own money${offered ? `, and the public subscribes for ${offered.toLocaleString('en-US')} shares, bringing in ${cur()}${raised.toLocaleString('en-US')}` : ''}.${reserved ? ` A further ${reserved.toLocaleString('en-US')} shares are authorized and held back in the treasury, to be sold when the road needs money.` : ''}${action.route ? '' : ' It has no track yet: apply for a charter for its first line.'}` });
      let done = next;
      // The line first: bankers lend on a line under construction.
      if (action.route) {
        const r = action.route;
        const extra = { ...(r.spec ? { spec: r.spec } : {}), ...(r.hold ? { hold: true } : {}) };
        done = r.via?.length
          ? railStep(done, { type: 'charterRoute', railroad: id, stops: [r.from, ...r.via, r.to], ...extra })
          : railStep(done, { type: 'charter', railroad: id, from: r.from, to: r.to, ...extra });
      }
      if (action.bonds && action.bonds.amount > 0) done = railStep(done, { type: 'issueBonds', railroad: id, amount: action.bonds.amount, bank: action.bonds.bank });
      return done;
    }
    case 'joinPool':
    case 'declinePool': {
      const pool = state.pools.find((p) => p.id === action.pool);
      if (!pool || !pool.invited.includes(action.railroad) || !canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const np = next.pools.find((p) => p.id === action.pool)!;
      np.invited = np.invited.filter((id) => id !== action.railroad);
      if (action.type === 'joinPool') {
        np.members.push(action.railroad);
        const rr = worldOf(state).network.railroads.get(action.railroad)!;
        next.companies[action.railroad]!.rateIndex = (rr.rateIndex ?? 1) * Math.pow(YEARLY_RATE_DRIFT, Math.max(0, state.year - worldOf(state).scenario.startYear));
        next.news.push({ kind: 'pool', text: `Your ${rr.short} joins the pool and charges the standard tariff. Cutting below it will break the pool.` });
      }
      return next;
    }
    case 'leavePool': {
      if (!canManage(state, action.railroad) || !state.pools.some((p) => p.members.includes(action.railroad))) return state;
      const next = structuredClone(state);
      for (const p of next.pools) p.members = p.members.filter((id) => id !== action.railroad);
      next.pools = next.pools.filter((p) => p.members.length >= 2);
      return next;
    }
    case 'setWages': {
      if (!canManage(state, action.railroad)) return state;
      const next = structuredClone(state);
      const c = next.companies[action.railroad]!;
      c.wages = action.wages;
      noteOverrule(next, action.railroad, 'wages');
      if (action.wages === 'standard' && c.strike) {
        c.strike = 0;
        next.news.push({ kind: 'event', text: `You restore the old wages on the ${worldOf(state).network.railroads.get(action.railroad)!.short} and the men go back to work.` });
      }
      return next;
    }
    case 'waterStock':
    case 'printShares':
    case 'cookBooks':
    case 'bribe':
    case 'injunction':
    case 'breakStrike':
    case 'sabotage': {
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      if (!applyDarkArt(next, action, rng)) return state;
      next.rngState = rng.state;
      return next;
    }
    case 'tradeBonds': {
      if (bondTradeProblem(state, action.railroad, action.face, action.side)) return state;
      const next = structuredClone(state);
      tradeBonds(next, action.railroad, action.face, action.side, next.news);
      return next;
    }
    case 'buyBondBlock': {
      if (blockProblem(state, action.block, action.face)) return state;
      const next = structuredClone(state);
      buyBlock(next, action.block, action.face, next.news);
      return next;
    }
    case 'milkRoad': {
      if (milkProblem(state, action.railroad, action.on)) return state;
      const next = structuredClone(state);
      setMilking(next, action.railroad, action.on, next.news);
      return next;
    }
    case 'passCoupon': {
      if (passCouponProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      passCoupon(next, rng, action.railroad, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'foreclosureBid': {
      if (bidProblem(state, action.railroad, action.amount)) return state;
      const next = structuredClone(state);
      placeBid(next, action.railroad, action.amount, next.news);
      return next;
    }
    case 'buyOutBackers': {
      if (buyOutProblem(state)) return state;
      const next = structuredClone(state);
      buyOut(next, next.news);
      return next;
    }
    case 'takeLoan':
    case 'repayLoan': {
      if (action.type === 'takeLoan' ? loanProblem(state, action.amount) : !(action.amount > 0) || !(state.personalLoan ?? 0) || state.cash <= 0) return state;
      const next = structuredClone(state);
      if (action.type === 'takeLoan') takeLoan(next, action.amount);
      else repayLoan(next, action.amount);
      return next;
    }
    case 'boardSlate': {
      if (slateProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      runSlate(next, action.railroad, next.news);
      return next;
    }
    case 'spinOff': {
      if (spinOffProblem(state, action.railroad, action.pairs, action.shares, action.name)) return state;
      const next = structuredClone(state);
      spinOff(next, action.railroad, action.pairs, action.shares, action.name, next.news);
      return next;
    }
    case 'flee': {
      if (fleeProblem(state)) return state;
      const next = structuredClone(state);
      flee(next, next.news);
      return next;
    }
    case 'callVote': {
      if (voteProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      electBoard(next, action.railroad, next.news);
      return next;
    }
    case 'adjournMeeting': {
      if (!boardOpen(state, action.railroad)) return state;
      const next = structuredClone(state);
      adjournBoard(next, action.railroad, next.news);
      return next;
    }
    case 'boardDelegate': {
      if (!boardOpen(state, action.railroad) || motionDone(state, action.railroad, 'delegated')) return state;
      const next = structuredClone(state);
      delegateBoard(next, action.railroad, next.news);
      return next;
    }
    case 'meetingCall': {
      if (!state.companies[action.railroad] || !(state.uncalled ?? []).includes(action.railroad) === action.call) return state;
      const next = structuredClone(state);
      const rest = (next.uncalled ?? []).filter((id) => id !== action.railroad);
      next.uncalled = action.call ? rest : [...rest, action.railroad];
      return next;
    }
    case 'boardMotion': {
      if (motionProblem(state, action.railroad, action.motion, action.target, action.mix, action.ratio)) return state;
      const next = structuredClone(state);
      putMotion(next, action.railroad, action.motion, action.target, next.news, action.name, action.mix, action.ratio);
      return next;
    }
    case 'shortRail': {
      if (railShortProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      sellRailShort(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'lend': {
      if (lendProblem(state, action.request, action.amount)) return state;
      const next = structuredClone(state);
      lend(next, action.request, action.amount, next.news);
      return next;
    }
    case 'coverRail': {
      if (railCoverProblem(state, action.railroad, action.shares)) return state;
      const next = structuredClone(state);
      coverRailShort(next, action.railroad, action.shares, next.news);
      return next;
    }
    case 'startScheme': {
      if (schemeProblem(state, action.kind, action.market, action.asset, action.stake ?? 0)) return state;
      const next = structuredClone(state);
      startScheme(next, action.kind, action.market, action.asset, action.stake ?? 0, next.news);
      return next;
    }
    case 'endScheme': {
      if (!state.schemes?.some((x) => x.id === action.id)) return state;
      const next = structuredClone(state);
      endScheme(next, action.id, next.news);
      return next;
    }
    case 'callCorner': {
      if (cornerProblem(state, action.market, action.asset)) return state;
      const next = structuredClone(state);
      callCorner(next, action.market, action.asset, next.news);
      return next;
    }
    case 'decideClaim': {
      if (claimProblem(state, action.id, action.choice)) return state;
      const next = structuredClone(state);
      decideClaim(next, action.id, action.choice, next.news);
      return next;
    }
    case 'joinSpecPool': {
      if (joinProblem(state, action.spec, action.stake)) return state;
      const next = structuredClone(state);
      joinPool(next, action.spec, action.stake, next.news);
      return next;
    }
    case 'tradeBogus': {
      if (bogusProblem(state, action.id, action.shares, action.side)) return state;
      const next = structuredClone(state);
      tradeBogus(next, action.id, action.shares, action.side, next.news);
      return next;
    }
    case 'hireAgent': {
      if (action.id ? agentProblem(state, action.kind, action.id) : !state.agents?.[action.kind]) return state;
      const next = structuredClone(state);
      hireAgent(next, action.kind, action.id, next.news);
      return next;
    }
    case 'agentJob': {
      if (jobProblem(state, action.job, action.target)) return state;
      const next = structuredClone(state);
      giveJob(next, action.job, action.target, next.news);
      return next;
    }
    case 'story': {
      if (storyProblem(state, action.story, action.target)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      runStory(next, action.story, action.target, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
    case 'rebate': {
      const { type: _t, ...offer } = action;
      if (rebateProblem(state, offer)) return state;
      const next = structuredClone(state);
      makeRebate(next, offer, next.news);
      return next;
    }
    case 'endRebate': {
      const next = structuredClone(state);
      return endRebate(next, action.id) ? next : state;
    }
    case 'coverShortfall': {
      if (coverProblem(state, action)) return state;
      const next = structuredClone(state);
      coverShortfall(next, action, next.news);
      return next;
    }
    case 'endTurn':
      return endTurn(state);
  }
}

/** What buying shares would cost you, the edge your trait gives included. */
export function sharesCost(state: RailGameState, railroad: string, n: number): number {
  return buyCost(state.companies[railroad]!, n) * (1 - tradeEdge(state));
}

/** Buy shares for cash. Mutates the state; false, and nothing done, if you have not the cash or the shares are not to be had. */
export function buyShares(state: RailGameState, railroad: string, n: number): boolean {
  const c = state.companies[railroad];
  if (!c || n <= 0 || n > publicShares(state, railroad)) return false;
  const cost = sharesCost(state, railroad, n);
  if (cost > state.cash) return false;
  state.cash -= cost;
  state.holdings[railroad] = (state.holdings[railroad] ?? 0) + n;
  recordDeal(state, { side: 'buy', id: railroad, qty: n, amount: cost });
  c.price = Math.round(fillPrice(c, n, 'buy') * 8) / 8;
  return true;
}

/** Sell shares you hold. Mutates the state; returns what they fetched. */
export function sellShares(state: RailGameState, railroad: string, n: number): number {
  const c = state.companies[railroad]!;
  const held = state.holdings[railroad] ?? 0;
  const k = Math.min(n, held);
  if (k <= 0) return 0;
  const proceeds = sellProceeds(c, k) * (1 + tradeEdge(state));
  state.cash += repayFromSale(state, proceeds);
  recordDeal(state, { side: 'sell', id: railroad, qty: k, amount: proceeds });
  state.holdings[railroad] = held - k;
  if (state.holdings[railroad] === 0) delete state.holdings[railroad];
  c.price = Math.round(fillPrice(c, k, 'sell') * 8) / 8;
  return proceeds;
}

function endTurn(state: RailGameState): RailGameState {
  const next = structuredClone(state);
  const rng = new Rng(next.rngState);
  const news: RailNews[] = [];
  // Each stage of the month books what it did to your cash.
  const book = cashClerk(next);
  const tills = snapTills(next);
  {
    const delays = roadDelays(next);
    executivesMonth(next, Object.fromEntries(worldOf(next).scenario.railroads.map((r) => [r.id, r.short])), news, delays);
  }
  officersMonth(next, news);
  workforceMonth(next, Object.fromEntries(worldOf(next).scenario.railroads.map((r) => [r.id, r.short])), news);
  laborMonth(next);
  adviceMonth(next, news);
  book('Salaries and fees');
  politicsMonth(next, news);
  federalMonth(next, rng, news);
  stateBillsMonth(next, rng, news);
  bossesMonth(next, rng, news);
  favoursMonth(next, rng, news);
  electionsMonth(next, rng, news);
  officeMonth(next, rng, news);
  book('Politics');
  operate(next, rng);
  leasesMonth(next, news);
  plantNews(next, news);
  timeline(next, news);
  consolidationsMonth(next, news);
  book('Consolidations of your roads');
  accidents(next, rng, news);
  opinionMonth(next, news);
  book('Other business');
  { const at = news.length; lobbyistMonth(next, rng, news); sentBy(news, at, 'lobby'); }
  book('Lobbying and bribes');
  agentsMonth(next, news);
  book('Your press men and detectives');
  gainsMonth(next);
  judgesMonth(next);
  book('Lawyers, judges and claims');
  buildLines(next, rng, news);
  worksMonth(next, news);
  worksOfficerMonth(next, news);
  rivalWorks(next, rng, news);
  rivalDoubling(next, rng, news);
  regaugeMonth(next, news);
  bridgesMonth(next, news);
  book('Building and charters');
  lendersMonth(next, news);
  directorLoansMonth(next, news);
  book('Interest and repayments on directors\' loans');
  bondsMonth(next, news);
  book('Other business');
  wreckingMonth(next, rng, news);
  book('Coupons on railroad bonds');
  if (next.month === 6 || next.month === 12) {
    closeHalf(next, news);
    scripHalf(next, news);
  }
  book('Dividends on railroad shares');
  checkSolvency(next, rng, news);
  indianaMonth(next, news);
  // The barons' consolidations come before anything that takes the roads as given this month.
  baronMergersMonth(next, news);
  const scenario0 = worldOf(next).scenario;
  const baronBuys = (id: string, shares: number) => {
    const c = next.companies[id]!;
    const cost = fillPrice(c, shares, 'buy') * shares;
    c.price = Math.round(fillPrice(c, shares, 'buy') * 8) / 8;
    return cost;
  };
  rivalsMonth(next, rng, news, baronBuys);
  promotersMonth(next, scenario0, news);
  raceMonth(next, news);
  rivalTricks(next, rng, news);
  defendLines(next, scenario0, news, baronBuys);
  book('Mergers and foreclosures');
  prospectsMonth(next, news);
  movePrices(next, rng);
  autoSplits(next, news);
  book('Other business');
  exchangeMonth(next, news);
  book('Coupons and dividends on the Exchange');
  streetMonth(next, news);
  book('Short sales');
  schemesMonth(next, news);
  book('Schemes on the Street');
  speculatorsMonth(next, news);
  bondMarketMonth(next, news);
  book('Plungers\' pools');
  { const at = news.length; claimsMonth(next, news); sentBy(news, at, 'attorney'); }
  book('Lawyers, judges and claims');
  railShortMonth(next, news);
  book('Short sales');
  {
    // Lending draws from a stream of its own, so the rest of the month runs as it would without it.
    const side = new Rng((next.rngState ^ 0x9e3779b9) >>> 0);
    lendingMonth(next, side, news);
    requestsMonth(next, side, news);
  }
  book('Interest and repayments on money lent');
  // The houses' blocks of bonds draw from a stream of their own too.
  bondBlocksMonth(next, new Rng((next.rngState ^ 0x5bd1e995) >>> 0), news);
  book('Railroad bonds from the banking houses');
  { const at = news.length; runOrders(next, news);
  lapseOrders(next, news); sentBy(news, at, 'broker'); }
  book('Orders filled by your broker');
  { const at = news.length; brokerMonth(next, news, () => rng.next()); sentBy(news, at, 'broker'); }
  book('Your account with a broker');
  { const at = news.length; marginMonth(next, news); sentBy(news, at, 'broker'); }
  book('Interest to your broker, and margin calls');
  meetHousehold(next, news);
  personalMonth(next, rng, news);
  book('The household');
  { const at = news.length; pressMonth(next, news); sentBy(news, at, 'press'); }
  agentJobsMonth(next, news);
  book('Your press men and detectives');
  socialMonth(next, news);
  book('Society');
  closeMeetings(next, news);
  seatDirectors(next, scenario0, news);
  rivalMeetings(next, worldOf(next).scenario, news);
  book('The boardroom');
  reckoning(next, rng, news);
  book('Other business');
  rebatesMonth(next, rng, news);
  {
    // Officers who know of the back-room work draw a stream of their own, so the rest of the month runs as it would without them.
    const side = new Rng((next.rngState ^ 0x5bd1e995) >>> 0);
    const short = (id: string) => worldOf(next).network.railroads.get(id)?.short ?? id;
    complicityMonth(next, side, news, {
      books: booksOut,
      rebates: rebateOut,
      ring: (s) => ringTalk(s),
      judge: judgeOut,
    }, short);
  }
  book('Rebates');
  legalMonth(next, rng, news);
  book('Lawyers, judges and claims');
  shellMonth(next, rng, news);
  book('Your construction company');
  // A road's use of each contract good this month, at the going price, to settle what it cannot use.
  const used = new Map<string, number>();
  industryMonth(next, worldOf(next), rng, news, (railroad, kind) => {
    const k = `${railroad}|${kind}`;
    if (!used.has(k)) used.set(k, roadUse(next, railroad, kind, 1));
    return used.get(k)!;
  });
  book('Your works');
  shippingMonth(next, worldOf(next), rng, news);
  corpOfficersMonth(next, news);
  book('Your shipping lines');
  {
    // Prospectors and other men's works draw from a stream of their own, so the rest of the month runs as it would without them.
    const side = new Rng((next.rngState ^ 0x27d4eb2f) >>> 0);
    resourcesMonth(next, side, news);
    capitalistsMonth(next, side, news);
  }
  lotsMonth(next, news);
  book('Town lots');
  // What you owe the banker and your backers is reckoned once the month's money is in: dividends, coupons, salaries, the shell's profits.
  loanMonth(next, news);
  book('Interest to your banker');
  backgroundMonth(next, news);
  book('Your backers and your trust');
  cycleMonth(next, news);
  moveConditions(next, rng, news);

  checkRuin(next, news);
  book('Sold up to meet your debts');
  if (next.finished) {
    // Ruined this month: the game ends where it stands.
  } else if (next.shot || (!next.continued && next.year === endYearOf(next) && next.month === 12)) {
    next.finished = true;
  } else {
    advance(next);
    growCities(next, news);
    if (next.month === 1) promotePlaces(next, news);
    { const at = news.length; newsEdgeMonth(next, news); sentBy(news, at, 'wire'); }
    news.unshift(...seasonNews(next.month));
    openMeetings(next, news);
    callBoards(next, news);
    watchTills(next, tills, state.month, news);
    if (next.month === 1) {
      for (const c of Object.values(next.companies)) c.rateIndex *= YEARLY_RATE_DRIFT;
      next.costLevel *= YEARLY_COST_DRIFT;
    }
  }
  milestoneNews(next, news);
  logRoads(next, state.year, state.month, state.news);
  next.archive.unshift({ year: state.year, month: state.month, items: state.news });
  if (next.archive.length > 36) next.archive.length = 36;
  next.news = stampDays(news, next.year, next.month, next.seed);
  book('Other business');
  next.worthHistory.push(railNetWorth(next));
  keepWorthSnap(next, roadNames(next));
  next.rngState = rng.state;
  return next;
}

/** Whether the boats are running this month, for the dateline. */
export function navigationOpen(state: RailGameState): boolean {
  return isMania(state.scenarioId) || waterOpen(state.month);
}
