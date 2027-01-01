import { boatHanding, boatLines, FIRST_BOATS, isFerryKind } from './lakeFerries';
import type { PaintedPortrait } from './portraitDesign';
import type { MonthClose } from './monthClose';
import { withIron } from './scenarios/marketRegions';
import { VILLAGE_STOPS } from './scenarios/villageStops';
import { splitAtRisen, withThroughStations, withVillageStops } from './villageStops';
import { freezeReports } from './report';
import { logRoads } from './roadLog';
import type { StrategicLedger } from './strategicTrades';
import { billDue, billingOf, constructionEnabled, postedConstruction, postedPaper, type ConstructionAccrual, type DailyJob } from './constructionAccrual';
import { datedNews, dateAt, lastDate, type NewsDate } from './chronology';
import { dockDraws, dockDues, type DockBooks } from './docks';
import type { MenAnswer } from './railwaymen';
import { tunnelLift } from './tunnel';
import { busDues, londonPower } from './tubes';
import { forthLift, type GreatPlan, type GreatWorkId } from './greatWorks';
import { raceLift, type Coast, type RaceMove } from './raceNorth';
import { localOperatingRate, type LocalRateInput, type LocalOperatingRate } from './operations';
import { postedLocal, reconcileLocalResult, type OperatingAccrual } from './localAccrual';
import { daysIn, exchangeDay, newClock, type SimulationClock } from './calendar';
import { financialProblem, validAction } from './actionValidation';
import { type ReceiverWarning } from './receiverWatch';
import type { WageWarning } from './wagesWatch';
import type { IllicitMonth } from './illicit';
import { type Brief } from './boardHire';
import { plateStep, type OfficePlate, type PlateAction } from './officePlates';
import { keepWorld, type WorldBook } from './worldBook';
import { actionCashLabel, keepWorthSnap, noteCash, type CashMonth, type WorthSnap } from './worthBook';
import { contractSplit, noteStock } from './contractPaper';
import { type Claim, type ClaimChoice } from './claims';
import { type RoadLogEntry } from './roadLog';
import { poolStakes, type BogusCompany, type Speculator } from './speculators';
import { schemeStakes, type Scheme, type SchemeKind, type SchemeMarket } from './schemes';
import type { ExchangeBan, RailCornerOp } from './street';
import { type AgentKind, type Agents } from './agents';
import { dropMatter, type DropMatter, type ManagerBook } from './manager';
import { type AgentAfter, type AgentJob, type JobId } from './agentJobs';
import { loansOutWorth, type LoanOut, type LoanRequest } from './lending';
import type { BaronPurse } from './purse';
import type { Memory, Watch } from './grudges';
import type { Goal } from './secondBest';
import type { Objective } from './objectivesBook';
import type { League } from './league';
import { railShortDividend, railShortsWorth, type RailShort } from './railShort';
import { capitaliseAtStart } from './scrip';
import { pressBoost, type Press, type Story } from './press';
import { rebateDeals, recordRebates, type RebateOffer, type RebatesState } from './rebates';
import { type Shortfall, checkRuin } from './shortfall';
import { calendarFirst, CALENDAR_LAST, CLIMATES, eraScale, peopleIn, type Sandbox } from './sandbox';
import { buildPrice, priceRatio } from './prices';
import { renewalPrice, trackPrice } from './railPrice';
import type { ChanceHistory } from './randomHistory';
import type { House } from './parties';
import type { HouseMembers } from './members';
import { noteCharterVote, type PolRecord } from './politicians';
import type { Backlash, Calm } from './backlash';
import { noteStateAid, type StateBudget } from './budgets';
import type { SuitMove, TrustMove, TrustSuit, WorksTrust } from './monopolies';
import type { Outcry } from './outcry';
import type { BlocFeel } from './blocTimes';
import { arrivalPlan, INTERVAL_MAX, INTERVAL_MIN, madeBarons, madeRoads, MAX_RIVALS, MAX_ROADS, sandboxLuck, shuffled } from './sandboxSetup';
import { backersCapital, backgroundOf, tradeEdge, type Backers } from './backgrounds';
import { grainTrade, type Cycle } from './cycle';
import { inDisgrace, type Motion } from './board';
import { difficultyOf, type Difficulty } from './difficulty';
import { extrasShock, foundedPrice, holdFloor, noiseScale, runRateEarnings, stallShock, thin, THIN_FLOAT } from './prospects';
import { possessionsValue, type ItemId, type Match, type Personal } from './personal';
import { lineOpen, withOwnedLines } from './edgeTowns';
import { fortuneScale, roundFortune } from './fortune';
import { type MergerOffer } from './baronMergers';
import { directorLoansOwed, isDirectorLoan } from './directorLoans';
import { applyPlayer, type NewGameOptions, type PlayerProfile } from './player';
import { creditOf, refundWarnings } from './credit';
import { charterBondLimit } from './charterCredit';
import { bondTrait, buildCostTrait, premiumTrait, revenueTrait, runningTrait } from './traits';
import { baronFx } from './baronFx';
import { Rng } from '../rng';
import {
  BOARD, conditionCost, CROWN,
  PLAYER, publicShares, type Maintenance, inTrust,
} from './control';
import {
  bondOffer, buildPace, CONTRACTOR_STOCK_PRICE, COST_PER_MILE, HILL_FACTOR, contractorById, DEFAULT_SPEC, GENERAL, QUALITY, stopLevel, CONTRACTOR_CREDIT, FLOATING_RATE,
  MIN_FOUNDING_CAPITAL, MIN_OWNERSHIP, RECEIVERSHIP_LIMIT, RECEIVERSHIP_MONTHS, REORGANISATION_RATE,
  surveyProblem, steelYear, upgradeCost, payMix, termsProblem, type BondOffer, type BuildSpec, type ContractTerms, type PayMix, type Project, type Upgrade,
} from './building';
import { buildNetwork, doubleTrackMiles, roadPair, routeMiles, type Network, type TrackRight } from './network';
import { type Pool, type Raid } from './rivals';
import type { Shippers } from './shipperRules';
import { shipperTerms } from './shippers';
import { regionalPay, regionalUpkeep, type BenefitId, type CraftGroup, type Discipline, type Hours, type LaborPolicy, type UnionPolicy } from './labor';
import { type BondBlock } from './bondBlocks';
import { beyondSaving, bondsWorth, foreclosureSale, frozenWorks, resumeWorks, windUp, writeDownBonds, type BondHolding, type ForeclosureSale } from './wrecking';
import { COOK_FACTOR, notorietyPremium, type DarkArt } from './darkArts';
import { strikeEffect } from './events';
import type { RouteAsk, RouteClaim } from './routeBills';
import type { DebtCommission, EndorseAsk, Endorsement, Side } from './endorsements';
import type { ConvictLease, Keep } from './convicts';
import type { CottonSeason } from './cotton';
import { awaitsMorgan, type MorganState } from './morgan';
import type { GaugeDay } from './gaugeDay';
import { coalReceipts, haulsAtPfennig } from './coalRate';
import { makeGood, type CrownAsk } from './crownStock';
import { saleService, type SaleAnswer } from './theSale';
import { ventureWorth } from './privateAge';
import { canalLeaves } from './canalBill';
import { houseDiscount, type HouseId } from './greatBanks';
import { lightTrade, type LightGauge } from './lightRailways';
import type { CartelAnswer } from './syndicate';
import type { AbroadId, Allotment, ConcessionAnswer } from './abroad';
import { warService, type WarOrder } from './germanWars';
import { keptForState } from './wantedLines';
import type { PurchasePlea } from './japanPurchase';
import { generalRefuses, noteGeneral, type InquiryAnswer } from './boom';
import { fundsTrack } from './datedHistory';
import { seedGermany, type GermanyState } from './germany';
import { londonPlaces, terminiAt, type LondonPlace } from './london';
import { seedInterest, type InterestState } from './interest';
import { electricBoost, electricSaving, type SiteKind } from './electricRoads';
import { seedJapan, treasuryPays, type JapanState } from './japan';
import type { RiceAnswer } from './riceRiots';
import type { BankAnswer } from './bankPanic';
import { busTrade } from './buses';
import { houseOwes, houseSaving, type HouseMove } from './familyHouse';
import type { QuakeAnswer } from './kantoQuake';
import type { RaidAnswer } from './airRaids';
import { frozenWorth, lidded, noSteel, warTrade } from './warControls';
import type { LetterAnswer, TakingAnswer } from './warOrders';
import type { CallAnswer } from './shareCalls';
import type { ActMove } from './idleActs';
import type { CommitteeAnswer } from './committees';
import { holdingStockWorth, type HoldingCo } from './holding';
import { aidFor, newLegislatures, TARIFF_FACTOR, type Legislature, type Tariff } from './politics';
import {
  constructionFactor, overrule, runningCostFactor, safetyUpkeep, serviceFactor, stepCondition, upkeepFactor, wageCostFactor, treasurerDiscount,
  type Executive, type Lever, type Post, type RollingStock, type Safety,
} from './executives';
import {
  shellWorth, shellActive, shellDividend, takeMarginOn,
  type PayoutRule, type Shell, type ShellRole,
} from './shell';
import type { FoundingPlan } from './shellFounding';
import { operateMonth, roadDelay, segmentLoad, type CarriedFlow, type FreightNoise, type MonthResult, type OperateInput, type Revenue, type RevenueSource } from './operations';
import { WORLD_SCENARIOS } from './worldMaps';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { railwayMania1844 } from './scenarios/railwayMania1844';
import { indiana1840 } from './scenarios/indiana1840';
import { gateway1847 } from './scenarios/gateway1847';
import { ruinService, seedRuin } from './reconstruction';
import { south1865 } from './scenarios/south1865';
import { germany1844 } from './scenarios/germany1844';
import { railwayInterest1848 } from './scenarios/railwayInterest1848';
import { japan1881 } from './scenarios/japan1881';
import { townsAt } from './scenarios/germanBorders';
import { type AidTally, type Pledge } from './pledges';
import { openingPriceLevel, rateEasing, type IndianaState } from './indiana';
import { pacificRace1864 } from './scenarios/pacificRace1864';
import { type RaceState } from './race';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { type Officeholders, type Race } from './elections';
import { AID_PAID, AID_PER_PERSON, DEPOT_COST, feederMiles, GRASPING_COST, hamletsOn, pointMiles, TRADE_LOCAL, townByName, townPopulation, townsBetween, townsOnRoute, villagesNear, type Town } from './towns';
import { worksBoost, worksCostFactor, worksMonth, worksUpkeep, yardCare, type Facility, type WorkKind, type WorkOrder } from './works';
import { federalBondDiscount, federalCostFactor, type BillId, type FederalMove, type FederalState } from './federal';
import { type GainKind } from './lobbying';
import { type Candidacy, type Office, type OfficeKind } from './office';
import { type BidTier, type BossState } from './bosses';
import { type Favours } from './favours';
import { leaseDividend, type Lease } from './leases';
import type { TrunkState } from './trunks';
import { keepTolls, tollRates, type PowerWay } from './runningPowers';
import type { TreatyMove } from './treaties';
import { openTenancy, type Tenancy } from './terminals';
import { stateLawCostFactor, type RoadLaw, type StateBillId, type StateBills, type StateLawId } from './stateBills';
import { type BudgetTier, type LobbyistId, type LobbyPreset, type ProjectOrder } from './lobbyist';
import { type GuardTier, type LegalState } from './legal';
import { type WorkAsk } from './worksOfficer';
import { repayFromSale } from './margin';
import { grantCharters, besideState, jealous, voteCharter, type OfficialMove } from './charters';
import { bankById, bankOffer, bankOpen, BANKS, type BankOffer, type BondIssue } from './banks';
import { houseShut, type BankBooks } from './bankBooks';
import type { FreightBooks } from './freightTerms';
import { freightDeals, recordFreight } from './freightSchemes';
import { FREIGHTS, planFlows, routesStillGood, type Flow, type Rates, type RouteBook } from './traffic';
import { iceNews, openShare, usualOpen, variableWinters, type WinterGame } from './winter';
import { WORLD_SEASONS } from './worldMaps/seasons';
import { RIOT_WORK, riotRoads } from './gaugeRiot';
import type { Freight, Gauge, Railroad, RailScenario, Segment } from './types';
import { takeOvers } from './types';
import { gaugeUpkeep, regaugeMonth, type Regauge } from './gauge';
import { crossingService, crossingsOf, lostBridges, recordCrossings, workOnCrossings, type BridgeAsk, type BridgeType, type BridgeWork, type Crossing } from './bridges';
import { brokerWorth, type BrokerAccount, type BrokerId } from './broker';
import { type MergerMix, type MergerPayment } from './merger';
import { trimSellOrders, type StandingOrder } from './orders';
import { exchangeWorth, RAIL_WEEK_PULL, type Exchange } from './exchange';
import { otherFirmsWorth } from './firmMarket';
import { seedFirms } from './otherFirms';
import { seedLines } from './baronIndustry';
import { baronDividend } from './baronInterests';
import type { FirmMove } from './firmControl';
import { coin, setCurrency } from './money';
import { FLOOD_PASS, floodsNow } from './marketShocks';
import { keepCarriage, type CarriageBook } from './carriage';
import { DIVIDENDS, noteIncome, roadsPaid, type Yearbook } from './yearbook';
import { roadWage, type TaxRoll, type WageBook } from './wageBook';
import { usualCoupon } from './creditRule';
import { GOODS, hasRegionMarkets, inCotton, interestLevel, keepLate, keepRailed, lanePulls, readyMarkets, regionOf, type RegionMarkets } from './regionMarkets';
import { HIRED_BOATS, keptTurned, segmentKeys, trackLimits, type BulkInput, type BulkTally, type TurnedWhy } from './bulkFreight';
import { initGrowth, sizesTraffic, startingSizes, tradeMix, trafficGrowth, type CityGrowthState } from './growth';
import { publicFinds, type Find } from './resources';
import { rivalShipments, type RivalWorks } from './capitalists';
import { lotsWorth, type LotHolding } from './townLots';
import { promotedCities, type PromotedTown } from './promotion';
import { eraOf, isFever, isGateway, isBritain, isMania, isSouth, marketOf, setEra, nationOf, inNation, isGermany, isInterest, isJapan } from './era';
import { type CorpKind, type CorpPost } from './corpOfficers';
import type { FirmKind, ShareDeal } from './companyShares';
import type { IndustryCo } from './worksCompany';
import { industriesWorth, industryShipments, type HoursRule, type Ownership, type OutputLevel, type SafetyRule, type ShippingRule, type SupplyRule, type UnionStance, type WageLevel, type Works, type WorksKind } from './industry';
import { shippingWorth, type LineKind, type LineLevers, type Payout, type ShippingLine, type VesselClass } from './shipping';
import {
  appealFactor, asBudget, behind, budgetCost, capacityFactor, dilapidation, engineRange, EQUIPMENT_PARTS, FACILITIES_PARTS, fuelFactor, newTech, newThisYear, PART_LABEL,
  railFrontier, railRating, startingTech, stepPart, TECH_PARTS, type Budget, type Tech,
} from './technology';
import { marketStep } from './actions/market';
import { personalStep } from './actions/personal';
import { boardStep } from './actions/board';
import { roadsStep } from './actions/roads';
import { buildingStep } from './actions/building';
import { politicsStep } from './actions/politics';
import { corporateStep } from './actions/corporate';
import { industryStep } from './actions/industry';
import { agentsStep } from './actions/agents';
import { endTurn } from './month';
import type { Forebear } from './succession';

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
  return (rr?.rateIndex ?? 1) * rateDrift(state, years) * rateEasing(state, years);
}
/** The tariff a road founded today opens with, the standard of the year. */
export function openingRate(state: RailGameState): number {
  const years = state.year - worldOf(state).scenario.startYear;
  return rateDrift(state, years) * rateEasing(state, years);
}
export const YEARLY_COST_DRIFT = 0.978;
/** Rates fall this much faster than costs each year, from competition and cheaper working, whatever prices do. */
export const RATE_SQUEEZE = YEARLY_RATE_DRIFT / YEARLY_COST_DRIFT;

/** Where rates stand, this many years in, against the scenario's opening tariffs. */
export function rateDrift(state: Pick<RailGameState, 'priceDrift'>, years: number): number {
  const y = Math.max(0, years);
  return state.priceDrift !== undefined ? state.priceDrift * Math.pow(RATE_SQUEEZE, y) : Math.pow(YEARLY_RATE_DRIFT, y);
}

const SCENARIOS: Record<string, RailScenario> = { [trunkLines1865.id]: trunkLines1865, [railwayMania1844.id]: railwayMania1844, [railwayInterest1848.id]: railwayInterest1848, [nyCentral1853.id]: nyCentral1853, [pacificRace1864.id]: pacificRace1864, [indiana1840.id]: indiana1840, [gateway1847.id]: gateway1847, [south1865.id]: south1865, [germany1844.id]: germany1844, [japan1881.id]: japan1881, ...Object.fromEntries(WORLD_SCENARIOS.map((s) => [s.id, s])) };
/** The maps as written, before their old roads were given the villages they pass: what passedVillages.test.ts works from. */
export const WRITTEN_SCENARIOS: Readonly<Record<string, RailScenario>> = Object.fromEntries(Object.entries(SCENARIOS).map(([id, s]) => [id, withThroughStations(s)]));
for (const id of Object.keys(SCENARIOS)) SCENARIOS[id] = withIron(withVillageStops(WRITTEN_SCENARIOS[id]!, VILLAGE_STOPS[id]));

export function getRailScenario(id: string): RailScenario {
  const s = SCENARIOS[id];
  if (!s) throw new Error(`Unknown scenario ${id}`);
  enterScenario(id);
  return s;
}

/** All the maps that can be played, the sandbox's own among them. */
export const RAIL_SCENARIOS: RailScenario[] = Object.values(SCENARIOS);

/**
 * Whatever game or map is in hand writes its own money and has its own
 * country: set the tables for this scenario. Cheap when they are set already.
 */
export function enterScenario(id: string, stage?: number): void {
  const s = SCENARIOS[id];
  if (!s) return;
  setCurrency(s.coin ?? s.currency);
  setEra(id, stage);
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
  /** The day it opened: local service starts the next day, through service the next month. */
  openedOn?: NewsDate;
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
  /** Ordered demand/geometry signatures for towns grown from villages. */
  promoted: string[];
}
const flowCache = new Map<string, FlowPlan>();
const remember = <T,>(m: Map<string, T>, k: string, v: T) => {
  if (m.size >= 8) m.delete(m.keys().next().value!);
  m.set(k, v);
};

/**
 * Everything the world is made from, read off the state as plain values and
 * references without building any strings. Asked for the world thousands of
 * times a month, nearly always of the same state, the last answer is given
 * again when these all match the last call's: the long key is built only when
 * something changed (or the state was copied, which gives new references).
 */
type WorldInputs = { scenarioId: string; facilities?: { railroad: string; city: string; kind: string }[]; finds?: Find[]; promoted?: PromotedTown[]; cut?: Record<string, string[]>; founded?: Railroad[]; built?: BuiltSegment[]; upgrades?: TrackUpgrade[]; merged?: Record<string, string>; gauges?: Record<string, Gauge>; renamed?: Record<string, { name: string; short: string }>; sandbox?: Sandbox; wound?: string[]; trunks?: { pairs?: Record<string, number>; docks?: DockBooks }; gaugeDay?: { done?: boolean }; beyond?: string[]; japan?: { diet?: boolean; wires?: boolean }; germany?: { stage?: number }; interest?: { powers?: TrackRight[]; clearing?: string[]; pairs?: Record<string, number>; docks?: DockBooks } };

/** What handing freight between two particular roads costs over the usual: the trunk lines' contracts in Gateway, a ring of treaty companies against an outsider in Britain. */
const pairsOf = (state: WorldInputs) => state.trunks?.pairs ?? state.interest?.pairs;
let lastWorld: { sig: unknown[]; world: World } | undefined;
// A route shape includes weights and spur endpoints, not just company and
// station ids. Sandbox roads reuse ids between seeds; spun-off roads may
// begin with their own track. These keys are never serialized in saves.
const segmentShape = (s: Segment) => [s.from, s.to, s.miles, s.junction?.on[0], s.junction?.on[1], s.junction?.along[0], s.junction?.along[1]];
const builtShape = (s: BuiltSegment) => JSON.stringify([s.railroad, ...segmentShape(s), s.stops ?? []]);
const roadShape = (r: Railroad) => [r.id, r.gauge, r.segments.map(segmentShape)];
const townShape = (p: PromotedTown) => JSON.stringify([p.id, p.population, p.trade, p.west, p.at, p.name, p.state, p.year, p.hilly]);
const addSegmentSignature = (sig: unknown[], s: Segment) => {
  sig.push(s.from, s.to, s.miles, s.junction?.on[0], s.junction?.on[1], s.junction?.along[0], s.junction?.along[1], s.stops?.length);
  for (const stop of s.stops ?? []) sig.push(stop);
};
const addRoadSignature = (sig: unknown[], r: Railroad) => {
  sig.push(r.id, r.name, r.short, r.gauge, r.segments.length);
  for (const s of r.segments) addSegmentSignature(sig, s);
};
function worldSignature(state: WorldInputs): unknown[] {
  const sig: unknown[] = [state.scenarioId, stageIn(state)];
  for (const f of state.finds ?? []) sig.push(f.city, f.industry, f.secretUntil);
  sig.push('|');
  for (const p of state.promoted ?? []) sig.push(p.id, p.population, p.trade, p.west, p.at[0], p.at[1], p.name, p.state, p.year, p.hilly);
  sig.push('|');
  for (const k in state.cut ?? {}) sig.push(k, state.cut![k]!.length, ...state.cut![k]!);
  sig.push('|');
  for (const r of state.founded ?? []) addRoadSignature(sig, r);
  sig.push('|');
  for (const b of state.built ?? []) { sig.push(b.railroad); addSegmentSignature(sig, b); }
  sig.push('|');
  for (const u of state.upgrades ?? []) sig.push(u.railroad, u.from, u.to, u.double, u.rail, u.stop);
  sig.push('|');
  for (const k in state.merged ?? {}) sig.push(k, state.merged![k]);
  sig.push('|');
  for (const k in state.gauges ?? {}) sig.push(k, state.gauges![k]);
  sig.push('|');
  for (const k in state.renamed ?? {}) sig.push(k, state.renamed![k]!.name, state.renamed![k]!.short);
  sig.push('|');
  for (const w of state.wound ?? []) sig.push(w);
  sig.push('|');
  sig.push(state.gaugeDay?.done);
  sig.push('|');
  for (const k of state.beyond ?? []) sig.push(k);
  const pairs = pairsOf(state);
  for (const k in pairs ?? {}) sig.push(k, pairs![k]);
  for (const p of state.interest?.powers ?? []) sig.push('|', p.road, p.over, p.from, p.to);
  sig.push('|');
  for (const id of state.interest?.clearing ?? []) sig.push(id);
  sig.push('|');
  for (const b of state.interest?.docks?.built ?? []) sig.push(b.port, b.room);
  sig.push('|');
  for (const f of state.facilities ?? []) if (isFerryKind(f.kind)) sig.push(f.railroad, f.city, f.kind);
  const sb = state.sandbox;
  if (sb) {
    sig.push('|', sb, sb.shift, sb.closed?.length, ...(sb.closed ?? []), sb.absent?.length, ...(sb.absent ?? []), sb.madeRoads?.length, sb.newBarons, sb.newBarons?.length, sb.arrivals);
    for (const r of sb.madeRoads ?? []) addRoadSignature(sig, r);
  }
  return sig;
}
const sameSignature = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** How far the country's government has moved: Germany's borders, or Japan's Diet. */
const stageIn = (state: Pick<WorldInputs, 'germany' | 'japan'>) => state.germany?.stage ?? (state.japan?.wires ? 2 : state.japan?.diet ? 1 : 0);

export function worldOf(state: WorldInputs): World {
  enterScenario(state.scenarioId, stageIn(state));
  const sig = worldSignature(state);
  if (lastWorld && sameSignature(lastWorld.sig, sig)) return lastWorld.world;
  const world = worldFor(state);
  lastWorld = { sig, world };
  return world;
}

function worldFor(state: WorldInputs): World {
  enterScenario(state.scenarioId, stageIn(state));
  const founded = state.founded ?? [];
  const closed = state.wound?.length ? [...(state.sandbox?.closed ?? []), ...state.wound] : state.sandbox?.closed ?? [];
  const absent = state.sandbox?.absent ?? [];
  const shift = state.sandbox?.shift ?? 0;
  const madeRoads = state.sandbox?.madeRoads ?? [];
  const newBarons = state.sandbox?.newBarons ?? [];
  const arrivals = state.sandbox?.arrivals;
  const madeKey = madeRoads.length || newBarons.length || arrivals ? `|mk:${JSON.stringify(madeRoads.map(roadShape))}:${newBarons.map((b) => b.id).join(',')}:${arrivals ? Object.entries(arrivals).map(([k, v]) => `${k}@${v.join('.')}`).join(',') : '-'}` : '';
  const sandKey = closed.length || absent.length || shift || madeKey ? `|sb:${shift}:${closed.join(',')}:${absent.join(',')}${madeKey}` : '';
  const built = state.built ?? [];
  const upgrades = state.upgrades ?? [];
  const merged = state.merged ?? {};
  const gauges = state.gauges ?? {};
  const renamed = state.renamed ?? {};
  const cut = state.cut ?? {};
  // Where Germany's borders run now: it changes who governs a town, and nothing about where traffic can go.
  const stage = stageIn(state);
  const cutKey = Object.keys(cut).length ? `|cut:${Object.entries(cut).map(([k, v]) => `${k}:${v.join('/')}`).join(',')}` : '';
  const pair = (s: Segment) => (s.from < s.to ? `${s.from}~${s.to}` : `${s.to}~${s.from}`);
  // Track spun off to another company is cut from the line it came with.
  // A village on one of the map's own roads that grows into a town breaks the road there, as it does a line built in the game.
  const risen = (state.promoted ?? []).map((p) => ({ id: p.id, name: p.name, at: p.at }));
  const spots = new Map<string, [number, number]>(getRailScenario(state.scenarioId).cities.map((c) => [c.id, [c.lon, c.lat]]));
  for (const p of risen) spots.set(p.id, p.at);
  const opened = (x: Railroad) => splitAtRisen(x.segments, risen, (id) => spots.get(id));
  // A stretch cut away before it was broken at a station takes all its pieces with it.
  const cutAway = (road: string, s: Segment) => cut[road]!.includes(pair(s)) || (s.whole ?? []).some(([from, to]) => cut[road]!.includes(pair({ ...s, from, to })));
  const kept = (x: Railroad) => {
    const segs = opened(x);
    return cut[x.id]?.length ? segs.filter((s) => !cutAway(x.id, s)) : segs;
  };
  // The breaks change the ways through, as new track would.
  const splitKey = risen.length ? (() => {
    const roads = [...getRailScenario(state.scenarioId).railroads, ...madeRoads, ...founded];
    const on = risen.filter((r) => roads.some((rr) => rr.segments.some((sg) => sg.stops?.includes(r.name)))).map((r) => r.id);
    return on.length ? `|sp:${on.join(',')}` : '';
  })() : '';
  /** Whether a depot added to a stretch since broken at a town lies on this piece of it. */
  const stopOnPiece = (seg: Segment, stop: string): boolean => {
    const a = spots.get(seg.from), b = spots.get(seg.to);
    const t = a && b ? townByName(stop, [a, b]) : undefined;
    if (!t || !a || !b) return false;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const along = ((t.at[0] - a[0]) * dx + (t.at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
    return along >= 0 && along <= 1;
  };
  // A new name changes nothing about where traffic can go: the flows are kept by the shape of the track alone.
  // Contracts and quarrels between roads change which way the freight goes, as a new shape of the track would.
  const pairs = pairsOf(state);
  const pairKey = pairs && Object.keys(pairs).length ? `|ix:${Object.entries(pairs).map(([k, v]) => `${k}=${v}`).join(',')}` : '';
  // Running powers and the Clearing House change the ways through as new track would.
  const rights = state.interest?.powers ?? [];
  const clearing = state.interest?.clearing ?? [];
  const agreedKey = `${rights.length ? `|rp:${rights.map((p) => `${p.road}>${p.over}:${p.from}-${p.to}`).join(',')}` : ''}${clearing.length ? `|ch:${clearing.join(',')}` : ''}`;
  // A coal dock draws coal to its town.
  const quays = dockDraws(state.interest?.docks);
  const quayKey = Object.keys(quays).length ? `|dk:${Object.entries(quays).map(([k, v]) => `${k}=${v}`).join(',')}` : '';
  // Boats on the lakes join their ports as track would.
  const ferries = (state.facilities ?? []).filter((f) => isFerryKind(f.kind));
  const boatKey = ferries.length ? `|bt:${ferries.map((f) => `${f.railroad}@${f.city}:${f.kind}`).join(',')}` : '';
  const foundedTrack = founded.filter(r => r.segments.length);
  const foundedShape = foundedTrack.length ? `|ft:${JSON.stringify(foundedTrack.map(roadShape))}` : '';
  const shapeKey = `${Object.entries(merged).map(([k, v]) => `${k}>${v}`).join(',')}|${Object.entries(gauges).map(([k, v]) => `${k}=${v}`).join(',')}${sandKey}${cutKey}${pairKey}${agreedKey}${quayKey}${foundedShape}${splitKey}${state.gaugeDay?.done ? '|shut' : ''}${state.beyond?.length ? `|bx:${state.beyond.join(',')}` : ''}${boatKey}`;
  const nameKey = Object.keys(renamed).length ? `|${Object.entries(renamed).map(([k, v]) => `${k}:${v.name}:${v.short}`).join(',')}` : '';
  const promoted = state.promoted ?? [];
  const trackKey = `${state.scenarioId}|${shapeKey}${promoted.length ? `|v:${JSON.stringify(promoted.map(townShape))}` : ''}|${JSON.stringify(built.map(builtShape))}`;
  // Strikes the country knows of mark their towns for what they are now.
  const struck = publicFinds(state);
  const madeDetails = madeRoads.length ? `|md:${JSON.stringify(madeRoads)}` : '';
  const key = `${trackKey}${nameKey}${madeDetails}${stage ? `|st:${stage}` : ''}|${founded.map((r) => `${r.id}:${r.name}`).join(',')}|${upgrades.map((u) => `${u.railroad}:${u.from}-${u.to}:${u.double ? 'd' : ''}${u.rail ?? ''}${u.stop ? `@${u.stop}` : ''}`).join(',')}${struck.length ? `|f:${struck.map((f) => `${f.city}=${f.industry}`).join(',')}` : ''}`;
  let world = worlds.get(key);
  if (!world) {
    const base = getRailScenario(state.scenarioId);
    // Lines beyond the map that a road owns are its track, from the day they open.
    // A sandbox's own copy of a road of history, with a rival at its head, stands in its place.
    const taken = new Set(madeRoads.map((r) => r.id));
    const all = [...withOwnedLines(base.railroads, base.edgeLines, state.beyond).filter((r) => !taken.has(r.id)), ...madeRoads, ...founded];
    const railroads = all.filter((rr) => !merged[rr.id] && !closed.includes(rr.id)).map((rr0) => {
      const rr = renamed[rr0.id] ? { ...rr0, ...renamed[rr0.id]! } : rr0;
      const extra = built.filter((b) => b.railroad === rr.id);
      const ups = upgrades.filter((u) => u.railroad === rr.id);
      const bought = all.filter((x) => merged[x.id] === rr.id).flatMap(kept);
      const own = kept(rr0);
      const gauge = gauges[rr.id] ?? rr.gauge;
      if (!extra.length && !ups.length && !bought.length && gauge === rr.gauge && own === rr0.segments) return rr;
      const segments = oneLinePerPair([...own, ...bought, ...extra.map(({ railroad: _, ...seg }) => seg)]).map((seg) => {
        // Work done on an old stretch before it was broken at a station counts on each piece.
        const on = (u: TrackUpgrade, a: string, b: string) => (u.from === a && u.to === b) || (u.from === b && u.to === a);
        const mine = ups.filter((u) => on(u, seg.from, seg.to) || (seg.whole?.some(([a, b]) => on(u, a, b)) && (!u.stop || stopOnPiece(seg, u.stop))));
        if (!mine.length) return seg;
        const added = mine.flatMap((u) => (u.stop && !seg.stops?.includes(u.stop) ? [u.stop] : []));
        return { ...seg, ...(mine.some((u) => u.double) ? { double: true } : {}), ...(mine.some((u) => u.rail) ? { rail: 'steel' as const } : {}), ...(added.length ? { stops: [...(seg.stops ?? []), ...added] } : {}) };
      });
      return { ...rr, gauge, segments };
    });
    // A sandbox may leave barons out and move the calendar: the men who remain come and go as many years later.
    const barons0 = absent.length || shift
      ? base.barons.filter((b) => !absent.includes(b.id)).map((b) => (shift ? {
        ...b, born: b.born + shift,
        ...(b.arrives ? { arrives: b.arrives + shift } : {}), ...(b.leaves ? { leaves: b.leaves + shift } : {}), ...(b.broke ? { broke: { ...b.broke, dies: b.broke.dies + shift } } : {}),
        ...(b.takesOver ? { takesOver: takeOvers(b).map((t) => ({ ...t, year: t.year + shift })) } : {}),
      } : b))
      : base.barons;
    // In a sandbox that sets its own arrivals, the men it names come when it says and the rest are there from the first.
    const barons = arrivals ? [...barons0, ...newBarons].map((b) => {
      if (b.heirOf) return b;
      const at = arrivals[b.id];
      const { arrives: _a, arrivesMonth: _m, arrivesText: _t, ...rest } = b;
      if (!at) return rest;
      const [year, month, debut] = at;
      return { ...rest, arrives: year, arrivesMonth: month, debut, ...(b.leaves && b.leaves <= year ? { leaves: year + 12 } : {}) };
    }) : newBarons.length ? [...barons0, ...newBarons] : barons0;
    const struckAt = new Map(struck.map((f) => [f.city, f.industry]));
    const cities0 = townsAt(promoted.length ? [...base.cities, ...promotedCities(promoted)] : base.cities, stage);
    const cities1 = quayKey ? cities0.map((c) => (quays[c.id] ? { ...c, draws: { ...c.draws, coal: (c.draws?.coal ?? 0) + quays[c.id]! } } : c)) : cities0;
    const cities = struckAt.size ? cities1.map((c) => (struckAt.has(c.id) && !c.industry ? { ...c, industry: struckAt.get(c.id)! } : c)) : cities1;
    const lines = base.edgeLines?.length ? { edgeLines: base.edgeLines.filter((l) => lineOpen(l, state.beyond)).map(({ opens: _o, ...l }) => l) } : {};
    const scenario = founded.length || built.length || upgrades.length || promoted.length || struck.length || shapeKey !== '|' || nameKey || stage || base.edgeLines?.length ? { ...base, railroads, barons, ...(cities !== base.cities ? { cities } : {}), ...(shift ? { startYear: base.startYear + shift, endYear: base.endYear + shift } : {}), ...lines } : base;
    const boats = ferries.length ? boatLines(state.scenarioId, ferries, new Map(railroads.map((r) => [r.id, r]))) : [];
    const handing = boats.length ? { ...boatHanding(boats, railroads, roadPair), ...pairs } : pairs;
    const network = buildNetwork(scenario, handing, state.gaugeDay?.done, { rights, clearing }, boats);
    let plan = flowCache.get(trackKey);
    if (!plan) {
      // New track only adds to the map: start from the routes of the last shape it grew from.
      const base = `${state.scenarioId}|${shapeKey}`;
      const sameKey = (a: BuiltSegment, b: BuiltSegment) => builtShape(a) === builtShape(b);
      // A village grown into a town only adds a place: the routes already found between the others still hold.
      const ids = promoted.map(townShape);
      const grewFrom = (p: FlowPlan) => p.promoted.length <= ids.length && p.promoted.every((id, i) => id === ids[i]);
      const growth = (p: FlowPlan) => p.built.length + p.promoted.length;
      let older: FlowPlan | undefined;
      for (const p of flowCache.values()) {
        if (p.base === base && grewFrom(p) && p.built.length <= built.length && growth(p) < built.length + ids.length && p.built.every((b, i) => sameKey(b, built[i]!)) && (!older || growth(p) > growth(older))) older = p;
      }
      const known = older ? routesStillGood(older.book, network, built.slice(older.built.length).flatMap((b) => b.junction ? b.junction.on.map((end, i) => ({ from: end, to: b.to, miles: b.miles + b.junction!.along[i]! })) : [b])) : undefined;
      const { flows, book } = planFlows(network, known);
      // Snapshot the route inputs, so an in-place correction cannot turn
      // an older route book into an apparent prefix of different track.
      const snapshot = built.map(b => ({ ...b, ...(b.stops ? { stops: [...b.stops] } : {}), ...(b.junction ? { junction: { on: [...b.junction.on] as [string, string], at: [...b.junction.at] as [number, number], along: [...b.junction.along] as [number, number] } } : {}) }));
      plan = { flows, book, base, built: snapshot, promoted: ids };
      remember(flowCache, trackKey, plan);
    }
    const flows = plan.flows;
    world = { scenario, network, flows };
    planOf.set(world, { key: trackKey, plan });
    remember(worlds, key, world);
  }
  return world;
}

/** The traffic plan each world was made with, under the key of its track. */
const planOf = new WeakMap<World, FlowTrade>();
/** A traffic plan as it passes between the page and the worker that settles the month. */
export interface FlowTrade {
  key: string;
  plan: FlowPlan;
}

/** The traffic plan for the state's track, worked out if need be, to hand to another thread. */
export function exportFlows(state: RailGameState, knownKeys: readonly string[] = []): FlowTrade | undefined {
  const trade = planOf.get(worldOf(state));
  return trade && !knownKeys.includes(trade.key) ? trade : undefined;
}

/** Plans this thread already has, so the settlement worker need not send them again. */
export function cachedFlowKeys(): string[] {
  return Array.from(flowCache.keys());
}

/** Take in a traffic plan worked out on another thread, so the network it was made for is not planned again here. */
export function importFlows(trade: FlowTrade | undefined): void {
  if (trade && !flowCache.has(trade.key)) remember(flowCache, trade.key, trade.plan);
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
  /** The state that owns the road outright: no shares to buy, no meetings, and its earnings go to the treasury of that state (crown.ts). */
  crown?: string;
  /** The state whose officials run the road for its shareholders. The shares still trade and pay, and carry no vote (crownStock.ts). */
  managed?: string;
  /** What a state guarantees on its shares, a year on their face (crownStock.ts). */
  guaranteed?: number;
  /** Notes to the War Department for the army's engines and cars, each with its months left and monthly payment. */
  armyNotes?: { left: number; monthly: number }[];
  /** Shares outstanding: those in the road's own treasury are not counted. */
  shares: number;
  /** The road's own shares, bought back and held in its treasury: no vote, no dividend. */
  treasuryStock?: number;
  /** Shares each original share has become through splits: 2 after one two-for-one, 4 after two. */
  split?: number;
  /** The extra demand a split draws in: new small buyers, coming in over some months and then done. */
  splitBuzz?: number;
  price: number;
  /** Your own dealing in it since prices last moved. */
  tape?: Tape;
  priceHistory: number[];
  /** Current dividend rate, dollars a share a year. */
  dividend: number;
  results: MonthResult[];
  accounts: HalfYearAccount[];
  rateIndex: number;
  /** What its shippers are used to paying and think of it, once it has left the standard tariff (shipperRules.ts). */
  shippers?: Shippers;
  topFlows: CarriedFlow[];
  /** On maps with regional markets: last month's tons of grain and coal offered to the road, carried by it, and offered that it could not take. */
  bulk?: Partial<Record<Freight, BulkTally>>;
  /** Last month, for each of those goods it turned away: why, and where it went, in tons by cause (bulkFreight.ts TurnedWhy). */
  turned?: Partial<Record<Freight, TurnedWhy>>;
  /** On maps with far ends off the edge: what the road earned on traffic to and from them, by the road that carries it over the edge, month by month for the last twelve (oldest first). */
  through?: Record<string, number[]>;
  /** What each road that carries traffic over the edge earned last month on the through traffic this road handed it, by that road. */
  handed?: Record<string, number>;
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
  /** The month a voting trust over its stock runs out, counted from year 0. */
  trust?: number;
  receivership: number;
  /** The Street has been told this road is borrowing to meet its coupons. */
  distress?: boolean;
  /** New shares given to contractors in the year now counting, against what they will take. */
  paperShares?: { since: number; base: number; issued: number };
  /** A company you founded during the game. */
  founded?: boolean;
  /** When you chartered it, as year × 12 + month − 1. */
  charteredAt?: number;
  /** Months since a founded road's first line opened; missing while it has none. */
  openMonths?: number;
  /** Interest and charges of building carried to the cost of a founded road before its line opens. */
  carried?: number;
  /** The market's humour when a founded road's stock was floated at par: its price before it opens moves against this. */
  floated?: number;
  /** The Street's doubts about an unopened road after a shock, 0 to MAX_DOUBT; fades month by month. */
  doubt?: number;
  /** What the public will pay over for a road with no trains yet, 1 at the height of the founders' boom and below nothing after it (boom.ts). */
  fever?: number;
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
  /** A court order you bought stopping the road's dividend: months left, and whether the market has yet to hear of it. */
  divEnjoined?: { months: number; fresh?: boolean };
  /** You cut the road's corruptible officers in on the back-room work: see complicity. */
  officerCut?: boolean;
  /** You could not pay their cut last month. */
  cutUnpaid?: boolean;
  /** Officers you sounded out about a cut who turned it down, by name. */
  cutRefused?: string[];
  /** The last year the management printed shares against you. */
  printedYear?: number;
  /** A supply company of yours is skimming the road's receipts. */
  milking?: boolean;
  /** The share of the receipts it skims; MILK_SHARE when unset. */
  milkRate?: number;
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
  /** Shares in an industrial company or a shipping line: its name as it was. */
  firm?: string;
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
  if (d.exchange || d.short || d.firm || !state.companies[d.id] || d.qty <= 0) return;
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
  if (basis) {
    // Holdings are certificates, not fractional shares. Match the whole-share
    // rounding used by stock dividends, forward splits and consolidations.
    // On a reverse split the discarded fraction is cashed out, so only its
    // proportional known cost leaves the basis. Do not invent a basis for
    // shares whose original purchase price was not recorded.
    const exact = basis.shares * k;
    const whole = k > 1 ? Math.round(exact) : Math.floor(exact + 1e-9);
    if (whole <= 0) delete state.shareBasis![id];
    else {
      if (k < 1 && exact - whole > 1e-9) basis.cost *= whole / exact;
      basis.shares = whole;
    }
  }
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
  noteIncome(state, `road:${id}`, amount);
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

export interface RailNews {
  kind: 'season' | 'dividend' | 'market' | 'report' | 'control' | 'building' | 'finance' | 'rivals' | 'pool' | 'event' | 'scandal' | 'politics' | 'advice' | 'personal';
  text: string;
  /** Advice: the drawer where you would act on it. */
  tab?: 'railroads' | 'construction' | 'industry' | 'politics' | 'markets';
  /** The road the item is about. */
  railroad?: string;
  /** The works of yours the item is about, where its picture asks for an answer. */
  works?: number;
  /** The railroad abroad whose shares it offers you. */
  abroad?: AbroadId;
  /** Day of the month it comes over the wire. */
  day?: number;
  /** Stable identity and dates for newly committed notices. Older saves lack these. */
  id?: string;
  occurred?: NewsDate;
  arrival?: NewsDate;
  /** A big event, which comes with a picture. */
  pop?: PopId;
  /** Word of next month, from a source of yours, before the papers have it. */
  tip?: boolean;
  /** A summons: the short charges, one per line, listed under the story. */
  reasons?: string[];
  /** The boss the item is about, for a defection you may bid against. */
  boss?: string;
  /** The rival barons whose moves the item reports, for each one's record of moves (rivalMoves.ts). Empty for routine business that names a baron but is no move of his. */
  barons?: string[];
  /** The man in your pay who sends this word, so you can have his reports stop the clock. */
  from?: NewsFrom;
  /** Cosmetic snapshots, independent of current staffing. */
  reporterPortrait?: PaintedPortrait;
  subjectPortrait?: PaintedPortrait;
}

/** The men in your pay whose reports can stop the clock: the Agents drawer's posts and your broker. */
export type NewsFrom = 'lobby' | 'press' | 'detective' | 'attorney' | 'wire' | 'manager' | 'guards' | 'broker';

/** Mark what a month's business added to the news since `start` as word from one of your men. */
export function sentBy(news: RailNews[], start: number, from: NewsFrom, portrait?: PaintedPortrait): void {
  for (let i = start; i < news.length; i++) {
    const n=news[i]!;
    news[i] = { ...n, from: n.from ?? from, ...((!n.from || n.from===from) && portrait && !n.reporterPortrait ? {reporterPortrait:portrait} : {}) };
  }
}

/** The events big enough for a picture of their own. */
export type PopId =
  | 'wedding' | 'birth' | 'mansion' | 'death'
  | 'arrest' | 'warrant' | 'suit' | 'inquiry' | 'shot'
  | 'expelled' | 'exposed' | 'bribery' | 'fraud' | 'injunction' | 'verdict' | 'embezzled' | 'disaster' | 'strikebreakers' | 'sabotage' | 'diluted'
  | 'crownBuy' | 'crownRuns' | 'stateOffer' | 'billBeaten' | 'leftOut' | 'warLoan' | 'mobilized' | 'syndicate' | 'bankLeaves' | 'abroad' | 'sultan' | 'charter' | 'charterLost' | 'election' | 'consolidated' | 'unconsolidated'
  | 'won' | 'lost' | 'cornered' | 'opened' | 'receiver' | 'foreclosure' | 'auction' | 'wreck' | 'strike'
  | 'defected'
  | 'gaugeDay' | 'morgan'
  | 'mergerOrder' | 'lineTaken' | 'raidWarning' | 'raid' | 'pacificWar' | 'surrender'
  | 'wideGauge' | 'wideWon' | 'rice' | 'quake' | 'bankRun' | 'bankShut' | 'gold'
  | 'call' | 'powers' | 'toll' | 'lloyds' | 'advance'
  | 'rateCase' | 'rates' | 'brakes' | 'greatWork' | 'race' | 'dock' | 'guarantee' | 'electric' | 'tubes' | 'buses' | 'men' | 'tunnel'
  | 'margin' | 'houses' | 'panic'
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
  clock: SimulationClock;
  /** Step 3E: local operating receipts and costs accrued in this open month. */
  operatingAccrual?: OperatingAccrual;
  /** Latest committed month close and immutable reports. Older saves lack this. */
  monthClose?: MonthClose;
  /** Actual daily construction cash changes during this open month. */
  constructionAccrual?: ConstructionAccrual;
  /** Miles of rail laid since the iron market last closed, by the town each job starts from. */
  railsLaid?: Record<string, number>;
  /** Actual rival review cursor and cash/share budgets for the open month. */
  strategicLedger?: StrategicLedger;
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
  /** How far prices have moved since the map's own opening year, as they reach a railroad's costs (prices.ts). Absent in a game that keeps the old steady fall. */
  priceDrift?: number;
  /** The price level the game opened at, against the map's own year. */
  priceOpen?: number;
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
  /** Lines beyond the map that have opened on their dates, by edgeTowns.lineKey. */
  beyond?: string[];
  /** Second tracks and steel laid on existing lines. */
  upgrades?: TrackUpgrade[];
  /** Roads you have folded into others: target to buyer. */
  merged?: Record<string, string>;
  /** Germany's subscriptions and the lines of its calendar already open (germany.ts). */
  germany?: GermanyState;
  /** Britain's calls, Acts and committees, and the lines of its calendar already open (interest.ts). */
  interest?: InterestState;
  /** What the Japanese treasury has promised, the lines of its calendar already open, and whether there is a Diet (japan.ts). */
  japan?: JapanState;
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
  /** The companies they belong to, on maps where works are companies: see worksCompany.ts. */
  industryCos?: IndustryCo[];
  /** The companies other men run, and your short sales of firms' shares, by firmKey: see firmControl.ts and firmMarket.ts. */
  otherCos?: IndustryCo[];
  firmShorts?: Record<string, RailShort>;
  /** Your shipping lines: see shipping.ts. */
  shippingLines?: ShippingLine[];
  /** Lines other men run: ones you founded and lost, and the barons' own. */
  otherLines?: ShippingLine[];
  /** The month each rival baron last went into a new business outside the railroads. */
  baronVentures?: Record<string, number>;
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
  /** The rivals' accounts with their brokers, by baron. */
  baronPurse?: Record<string, BaronPurse>;
  /** What each rival has lately done, by deed and road, and the month he did it, counted from the year nought (rivalMind.ts). */
  baronMinds?: Record<string, Record<string, number>>;
  /** What each rival has been done, and by whom (grudges.ts). */
  baronGrudges?: Record<string, Memory>;
  /** How the roads and your blocks in them stood last month, to tell what has been done since. */
  baronWatch?: Watch;
  /** Objectives the rivals have had to give up, and what they are after instead (secondBest.ts). */
  baronGoals?: Record<string, Goal[]>;
  /** What the men of no history have settled on (madeAims.ts). */
  baronAims?: Record<string, Objective[]>;
  /** Barons acting together against one man, and who had it done to him last (league.ts). */
  league?: League;
  leagueRest?: { who: string; until: number };
  /** The private terms works ship on, and what is being asked for (freightTerms.ts). */
  freight?: FreightBooks;
  /** What the banking houses have, owe and hold (bankBooks.ts). */
  bankBooks?: BankBooks;
  /** The house that had lent on your shares and shut, until your broker has called for a full margin. */
  marginPressed?: string;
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
  /** You age, die and leave the house to an heir (succession.ts). */
  oldAge?: boolean;
  /** Died with no heir: the game ended with you. */
  died?: boolean;
  /** The heads of the house before you. */
  lineage?: Forebear[];
  /** The age your doctor last warned you at. */
  warnedAge?: number;
  /** Fled abroad out of the courts' reach: the game ended with your flight. */
  fled?: boolean;
  /** Overdrawn, with nothing to sell and no banker to lend: the game ended in bankruptcy. */
  ruined?: boolean;
  /** Campaign money given ahead of the next election, by legislature. */
  campaigns?: Record<string, number>;
  /** Officials elected since the game began, by office. */
  officeholders?: Officeholders;
  /** The seats in every house, party by party (parties.ts). */
  houses?: Record<string, House>;
  /** The named members of each house, in the scenarios with blocs (members.ts). */
  members?: Record<string, HouseMembers>;
  /** What each man in office has done: his votes, and the money he took (politicians.ts). */
  politicians?: Record<string, PolRecord>;
  /** How angry each state you have troubled is with you, and what has come of it (backlash.ts). */
  backlash?: Record<string, Backlash>;
  /** In a sandbox of chance history, how far each house has drifted from the record. */
  partyDrift?: Record<string, number>;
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
  /** What your manager has put on your Desk, and what he has said before. */
  managerBook?: ManagerBook;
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
  /** The Exchange's governing committee has suspended or expelled you for wash sales. */
  exchangeBan?: ExchangeBan;
  /** A baron cornering the stock of a road you run. */
  railCorner?: RailCornerOp;
  /** Months left on the man you keep at the Treasury, who tells you before it sells gold. */
  treasuryMan?: number;
  /** The plungers: speculators who trade on the Exchange and never run a road. */
  speculators?: Speculator[];
  nextSpeculator?: number;
  /** Plungers who have failed or left, so the same man does not come back. */
  specGone?: string[];
  /** Men of history carried out before their time, and the month each may come back. */
  specAway?: Record<string, number>;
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
  /** The wars and fires of a sandbox whose history is the dice's. */
  chanceHistory?: ChanceHistory;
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
  /** Bonds the treasurer has already written of as coming due: road:holder:year:month. */
  dueNoted?: string[];
  /** Your banker's warning that your cash will not meet your men's wages at the end of this month. */
  wageWarning?: WageWarning;
  nextMergerOffer?: number;
  /** When a baron last asked to buy each of your roads, as year × 12 + month − 1. */
  mergerAsked?: Record<string, number>;
  /** The year a baron of your own making began in, when his background's sums were scaled to it, and by how much. */
  backgroundYear?: number;
  backgroundScale?: number;
  /** What your family or backers have already said to you. */
  backgroundFlags?: Record<string, boolean>;
  /** Notoriety a bear raid in hard times has left on your name for good. */
  shortFloor?: number;
  /** The year an inventor's patent runs out, and its royalties with it. */
  patentEnds?: number;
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
  /** Gateway to Chicago: the trunk lines' bids for leases, their traffic contracts and their quarrels. */
  trunks?: TrunkState;
  /** Roads that rent their way into a great city through another road's terminal. */
  terminals?: Tenancy[];
  /** The South: share of each road's line out of service, wrecked in the war. */
  ruin?: Record<string, number>;
  /** Your wrecked roads you have put every gang on. */
  rushing?: string[];
  /** Lots of the army's engines and cars still for sale. */
  armyLots?: number;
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
  /** Railroad Fever's route bonus bills a road has won from the legislature, by bill. */
  routeBills?: Record<string, RouteClaim>;
  /** Route bonus bills repealed unclaimed because a road already joined their towns, or the state went bankrupt. */
  routeBillsWithdrawn?: string[];
  /** The route bills have been repealed for the state's default. */
  routeBillsBroke?: boolean;
  /** Claims on route bonus bills before the legislature, by bill, yours and the barons'. */
  routeAsks?: Record<string, RouteAsk>;
  /** When a road the house refused may ask for a bill again, as railroad|bill to months since year 0. */
  routeRefused?: Record<string, number>;
  /** Roads whose bonds a Southern state endorses by the mile, as railroad|state. */
  endorsements?: Record<string, Endorsement>;
  /** Requests for an endorsement before a house, as railroad|state. */
  endorseAsks?: Record<string, EndorseAsk>;
  /** When a road a house refused may ask it again, as railroad|state to months since year 0. */
  endorseRefused?: Record<string, number>;
  /** The Southern states whose houses have changed hands for good, and when, in months since year 0. */
  redeemed?: Record<string, number>;
  /** The side you put your money behind before a state changed hands. */
  redemptionSides?: Record<string, Side>;
  /** Commissions named to go through a state's endorsed bonds. */
  debtCommissions?: Record<string, DebtCommission>;
  /** Your leases of convicts, by state. */
  convicts?: Record<string, ConvictLease>;
  /** The holding companies in the field, by their id among the barons. */
  holdingCos?: Record<string, HoldingCo>;
  /** The cotton season in the South. */
  cotton?: CottonSeason;
  /** The regions' ledgers of grain, coal and iron, where the map has them. */
  regionMarkets?: RegionMarkets;
  /** What a day's work fetches in each region, where the map has regional markets. */
  wages?: WageBook;
  /** What each state could tax at the end of each year, oldest first. */
  taxRolls?: TaxRoll[];
  /** What the roads you run carried, lane by lane, for the statistician. */
  carriage?: Record<string, CarriageBook>;
  /** A page for each year closed, kept for good, for the statistician. */
  yearbook?: Yearbook;
  /** The barons' fortunes month by month and the towns' people year by year, for the Statistician's Office. */
  worldBook?: WorldBook;
  /** The pages of the Statistician's Office you have kept by name. */
  plates?: OfficePlate[];
  /** Roads of the South that have ever been in receivership. */
  fellRoads?: string[];
  /** Morgan's plans for the South's bankrupt roads. */
  morgan?: MorganState;
  /** The South's change of gauge, 1886. */
  gaugeDay?: GaugeDay;
  /** Men who died under leases you have given up. */
  convictDead?: number;
  /** Each state's own books, where the map has them (budgets.ts). */
  budgets?: Record<string, StateBudget>;
  /** The outcry in each state against whoever carries most of its freight (monopolies.ts). */
  outcries?: Record<string, Outcry>;
  /** Trusts in the works trades. */
  trusts?: WorksTrust[];
  /** Suits to break up a combination. */
  trustSuits?: TrustSuit[];
  /** Roads a court has made a man give up, and the month he may have the chair again. */
  parted?: Record<string, { who: string; until: number }>;
  /** Men whose roads sit in a holding company, and the month it was chartered. */
  shields?: Record<string, number>;
  /** The month you last asked each road's competitors into a pool. */
  poolAsked?: Record<string, number>;
  /** States that have stopped paying their bondholders, and the month they pay again. */
  broke?: Record<string, number>;
  /** How each house's blocs feel about the times, and what the last election made of it (blocTimes.ts). */
  blocFeel?: Record<string, BlocFeel>;
  blocSeats?: Record<string, BlocFeel>;
  /** States that have defaulted on their debts. */
  defaulted?: string[];
  /** Roads you run that you are keeping out of a consolidation to come, by its id. */
  stayOut?: Record<string, string[]>;
}

export type RailAction =
  | { type: 'claimRouteBill'; bill: string; railroad: string }
  | { type: 'routeBillMove'; bill: string; move: FederalMove; side: 1 | -1 }
  | { type: 'pressRouteBill'; bill: string }
  | { type: 'askEndorsement'; railroad: string; state: string }
  | { type: 'endorseMove'; railroad: string; state: string; move: FederalMove; side: 1 | -1 }
  | { type: 'certifyAhead'; railroad: string; state: string }
  | { type: 'endorseCut'; railroad: string; state: string; cut: number }
  | { type: 'backSide'; state: string; side: Side }
  | { type: 'commissionMove'; railroad: string; state: string; move: FederalMove; side: 1 | -1 }
  | { type: 'leaseConvicts'; state: string; men: number; keep: Keep }
  | { type: 'endConvicts'; state: string }
  | { type: 'holdingStock'; firm: string; shares: number }
  | { type: 'holdingTender'; firm: string; railroad: string }
  | { type: 'holdingOutbid'; firm: string }
  | { type: 'holdingBlock'; firm: string }
  | { type: 'payAssessment'; railroad: string }
  | { type: 'holdingSteer'; firm: string; railroad: string | null }
  | { type: 'buy'; railroad: string; shares: number; margin?: boolean }
  | { type: 'repayMargin'; amount: number }
  | { type: 'buyItem'; item: ItemId; variant?: string }
  /** A possession by its kind, or a painting as 'art:mill'. */
  | { type: 'sellItem'; item: ItemId | `art:${string}` }
  | { type: 'buyPainting'; painting: string }
  | { type: 'charity'; level?: string }
  | { type: 'trip'; trip: string }
  | { type: 'marry'; match: Match }
  | { type: 'adopt' }
  | { type: 'chooseHeir'; child: string }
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
  /** A works' freight and the roads: ask one for part of its charges back, take its letter, break a bargain off, or answer an owner who asks your road. */
  | { type: 'freightAsk'; works: number; railroad: string }
  | { type: 'freightSign'; works: number; railroad: string }
  | { type: 'freightEnd'; id: number }
  | { type: 'freightAnswer'; id: number; cut: number }
  /** An agreement of a whole trade with the roads: get one up, answer another man's, or leave it. */
  | { type: 'evenAsk'; works: number; drawback?: boolean }
  | { type: 'evenAnswer'; id: number; yes: boolean }
  | { type: 'evenLeave'; id: number }
  | { type: 'hireAgent'; kind: AgentKind; id: string | null }
  | DropMatter
  | { type: 'agentJob'; job: JobId; target?: string }
  | { type: 'startScheme'; kind: SchemeKind; market: SchemeMarket; asset: string; stake?: number }
  | { type: 'endScheme'; id: number }
  | { type: 'callCorner'; market: SchemeMarket; asset: string }
  | { type: 'startSqueeze'; kind: 'squeeze' | 'flood'; railroad: string; freight: Freight; asset: string }
  | { type: 'lockUp'; stake: number }
  | { type: 'treasuryMan' }
  | { type: 'joinSpecPool'; spec: number; stake: number }
  | { type: 'decideClaim'; id: number; choice: ClaimChoice }
  | { type: 'tradeBogus'; id: number; shares: number; side: 'buy' | 'sell' }
  | { type: 'shortRail'; railroad: string; shares: number }
  | { type: 'coverRail'; railroad: string; shares: number }
  | { type: 'lend'; request: number; amount: number }
  | { type: 'coverShortfall'; items?: string[]; shares?: Record<string, number> }
  | { type: 'boardDelegate'; railroad: string }
  /** Whether this road's annual meeting calls you in when it sits. */
  | { type: 'meetingCall'; railroad: string; call: boolean }
  | PlateAction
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
  | { type: 'organizeShell'; name: string; plan?: FoundingPlan }
  | ({ type: 'foundWorks'; kind: WorksKind; city: string; name?: string } & Ownership)
  | { type: 'setOfficerCut'; railroad: string; on: boolean }
  | { type: 'hireCorpOfficer'; kind: CorpKind; id: number; post: CorpPost; candidate: number }
  | { type: 'fireCorpOfficer'; kind: CorpKind; id: number; post: CorpPost }
  | { type: 'corpBoardHire'; kind: CorpKind; id: number; brief: Brief }
  | { type: 'worksLevers'; id: number; output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule; hours?: HoursRule; store?: boolean; safety?: SafetyRule; union?: UnionStance; supply?: SupplyRule }
  | { type: 'worksBonds'; id: number; amount: number; years: number }
  | { type: 'retireWorksBonds'; id: number; bond: number }
  | { type: 'worksContract'; id: number; railroad: string; tons: number; price: number; years: number }
  | { type: 'breakWorksContract'; id: number; contract: number }
  | { type: 'amendWorksContract'; id: number; contract: number; tons: number; price: number; years: number }
  | { type: 'expandWorks'; id: number }
  | { type: 'improveWorks'; id: number; item: string }
  | { type: 'sellWorks'; id: number }
  | { type: 'foundLine'; kind: LineKind; home: string; calls: string[]; cls: VesselClass; capital: number; name?: string; stake?: number }
  | { type: 'orderVessel'; id: number; cls: VesselClass }
  | { type: 'sellVessel'; id: number; vessel: number }
  | { type: 'lineCalls'; id: number; calls: string[] }
  | ({ type: 'lineLevers'; id: number } & LineLevers)
  | { type: 'linePayIn'; id: number; amount: number }
  | { type: 'lineBonds'; id: number; amount: number; years: number }
  | { type: 'retireLineBonds'; id: number; bond: number }
  | { type: 'sellLine'; id: number }
  | { type: 'survey'; city: string }
  | { type: 'buyRivalWorks'; id: number; co?: number }
  | { type: 'firmShares'; firm: FirmKind; id: number; deal: ShareDeal; shares: number; margin?: boolean }
  | { type: 'firmShort'; firm: FirmKind; id: number; shares: number }
  | { type: 'firmCover'; firm: FirmKind; id: number; shares: number }
  | { type: 'firmMove'; firm: FirmKind; id: number; move: FirmMove }
  | { type: 'firmDividend'; firm: FirmKind; id: number; amount: number }
  | { type: 'companyPayIn'; id: number; amount: number }
  | { type: 'companyPayout'; id: number; payout: Payout }
  | { type: 'combineCompanies'; id: number; into: number; name?: string; keep?: Partial<Record<'president' | 'treasurer' | 'counsel', 'from' | 'into'>> }
  | { type: 'buyLots'; city: string; amount: number }
  | { type: 'sellLots'; city: string }
  | { type: 'sellLot'; city: string; spot?: number }
  | { type: 'sellAllLots' }
  | { type: 'buyLot'; city: string; spot?: number }
  | { type: 'buildHouses'; city: string; spot?: number }
  | { type: 'buyLocalWorks'; city: string; kind: WorksKind; co?: number }
  | { type: 'askCrown'; railroad: string; ask: CrownAsk }
  | { type: 'askAid'; railroad: string }
  | { type: 'askLeave'; railroad: string; line: string }
  | { type: 'warLoan'; face: number }
  | { type: 'purchasePlea'; railroad: string; plea: PurchasePlea }
  | { type: 'purchaseBill'; move: FederalMove; side: 1 | -1 }
  | { type: 'electrify'; railroad: string }
  | { type: 'lineSite'; railroad: string; kind: SiteKind; city: string }
  | { type: 'opera'; railroad: string }
  | { type: 'allotment'; how: Allotment }
  | { type: 'gaugeBill'; move: FederalMove; side: 1 | -1 }
  | { type: 'askBranch'; line: string }
  | { type: 'riceRiot'; answer: RiceAnswer }
  | { type: 'quakeAnswer'; answer: QuakeAnswer }
  | { type: 'bankAnswer'; answer: BankAnswer }
  | { type: 'busLine'; railroad: string }
  | { type: 'warLetter'; answer: LetterAnswer }
  | { type: 'warTaking'; answer: TakingAnswer }
  | { type: 'raidAnswer'; answer: RaidAnswer }
  | { type: 'familyHouse'; move: HouseMove }
  | { type: 'lasker'; answer: InquiryAnswer }
  | { type: 'answerCall'; railroad: string; answer: CallAnswer }
  | { type: 'idleAct'; railroad: string; key: string; move: ActMove }
  | { type: 'treaty'; railroad: string; move: TreatyMove; treaty: string }
  | { type: 'signTreaty'; railroad: string; other: string; share: number; years: number; shut?: string }
  | { type: 'seekPower'; railroad: string; over: string; from: string; to: string; how: PowerWay }
  | { type: 'endPower'; id: string }
  | { type: 'answerPower'; id: string; yes: boolean }
  | { type: 'clearing'; railroad: string }
  | { type: 'takeLine'; key: string }
  | { type: 'terminus'; railroad: string; stop: string }
  | { type: 'rateCase'; id: string; answer: 'settle' | 'fight' }
  | { type: 'throughRates'; railroad: string; other: string }
  | { type: 'reviseRates'; railroad: string; raise: boolean }
  | { type: 'proveRates'; railroad: string }
  | { type: 'fitBrakes'; railroad: string; debentures?: boolean }
  | { type: 'greatWork'; railroad: string; work: GreatWorkId; plan: GreatPlan | 'stop' }
  | { type: 'raceMove'; railroad: string; move: RaceMove }
  | { type: 'raceBet'; side: Coast; sum: number }
  | { type: 'coalDock'; railroad: string; port: string; room: number }
  | { type: 'guarantee'; sum: number }
  | { type: 'electrifyLondon'; railroad: string; borrow?: boolean }
  | { type: 'tubeActs' }
  | { type: 'buyBuses'; railroad: string }
  | { type: 'railwaymen'; answer: MenAnswer }
  | { type: 'tunnelBill'; canvass: number | null }
  | { type: 'lloyds'; railroad: string; move: 'sell' | 'fund' | 'redeem'; amount?: number }
  | { type: 'advance'; move: 'take' | 'repay'; amount: number }
  | { type: 'committee'; railroad: string; answer: CommitteeAnswer | 'ask' }
  | { type: 'answerSale'; railroad: string; answer: SaleAnswer }
  | { type: 'cartel'; id: number; answer: CartelAnswer }
  | { type: 'houseBank'; railroad: string; bank: HouseId | null }
  | { type: 'buildLight'; city: string; miles: number; gauge: LightGauge }
  | { type: 'sellLight'; id: number }
  | { type: 'tradeAbroad'; id: AbroadId; face: number }
  | { type: 'concession'; answer: ConcessionAnswer }
  | { type: 'coalRate'; railroad: string; on: boolean }
  | { type: 'warOrder'; railroad: string; order: WarOrder }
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
  | { type: 'shellPayout'; rule: PayoutRule }
  | { type: 'shellCapital'; amount: number }
  | { type: 'shellGift'; key: string; share: number }
  | { type: 'tradeAsset'; id: string; lots: number }
  | { type: 'sellShort'; id: string; lots: number }
  | { type: 'coverShort'; id: string; lots: number }
  /** The commodity pits trade up to this week of the month (0 to 3). */
  | { type: 'exchangeWeek'; week: number }
  | { type: 'datedEvents' }
  | { type: 'strategicReview' }
  | { type: 'placeOrder'; order: Omit<StandingOrder, 'id' | 'placed' | 'mark' | 'armed'> }
  | { type: 'cancelOrder'; id: string }
  | { type: 'absorb'; buyer: string; target: string; payment: MergerPayment | MergerMix; name?: string }
  /** Keep a road you run out of a consolidation on the calendar, or put it back in. */
  | { type: 'stayOut'; consolidation: string; railroad: string; out: boolean }
  | { type: 'retireBonds'; railroad: string; issue: number; amount: number }
  | { type: 'cancelWork'; id: string }
  /** Buy a share of a city's union station, or join the roads building it. */
  | { type: 'shareStation'; railroad: string; city: string }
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
  /** See the railroad committee's chairman about the bill before his house: report it favorably, or keep it in committee. */
  | { type: 'seeChairman'; body: string; side: 1 | -1 }
  /** Work on one politician: pay him, promise him something, or do as you promised. */
  | { type: 'seeMan'; body: string; id: string; move: 'pay' | 'promise' | 'keep' }
  /** Cool a state's anger: a gift to it, or a word in its papers. */
  | { type: 'calm'; body: string; move: Calm }
  /** Form a trust in a works trade, go into one, or come out of it. */
  | { type: 'worksTrust'; kind: WorksKind; move: TrustMove }
  /** Ask the roads that compete with one of yours into a pool. */
  | { type: 'proposePool'; railroad: string }
  /** Charter a company to hold the shares of your roads. */
  | { type: 'holdingCharter' }
  /** Answer a suit against your combination, or help one against a rival's. */
  | { type: 'trustSuit'; suit: number; move: SuitMove }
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
  /** Bid to buy back a boss who sold you out to a rival. */
  | { type: 'bossBid'; id: string; tier: BidTier }
  /** Grant or refuse a member's favour. */
  | { type: 'favour'; id: number; grant: boolean }
  /** Give a leased line back, paying a year's rental. */
  | { type: 'surrenderLease'; lessor: string }
  | { type: 'takeLeaseBid'; road: string; trunk: string }
  | { type: 'raiseLeaseBid'; road: string; trunk: string }
  | { type: 'answerContract'; road: string; trunk: string; sign: boolean }
  | { type: 'breakContract'; road: string }
  | { type: 'ownTerminal'; road: string; city: string }
  | { type: 'armyLot'; road: string }
  | { type: 'rushRebuild'; road: string; on: boolean }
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
  | { type: 'sellDirectorNote'; railroad: string; index: number; face: number }
  | { type: 'issueStock'; railroad: string; shares: number }
  | { type: 'buyIn'; railroad: string; shares: number }
  | { type: 'resellTreasury'; railroad: string; shares: number }
  | {
      type: 'found'; name: string; capital: number; home?: string;
      /** An electric road, under the law for streetcars, and whether on the wide gauge (electricRoads.ts). */
      electric?: boolean; wide?: boolean;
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
  | { type: 'hireGuards'; on: boolean; tier?: GuardTier }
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
  | { type: 'milkRoad'; railroad: string; on: boolean; rate?: number }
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
  const steel = noSteel(state);
  if (steel) return steel;
  const pending = [...state.projects];
  for (let k = 1; k < stops.length; k++) {
    const why = surveyProblem(network, rr, pending, stops[k - 1]!, stops[k]!, state.year) ?? keptForState(state, railroad, stops[k - 1]!, stops[k]!);
    if (why) return stops.length > 2 ? `${network.cities.get(stops[k - 1]!)?.name} to ${network.cities.get(stops[k]!)?.name}, ${why}` : why;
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

/** Construction still to pay for on a company's lines. A general contractor has taken his pay in shares, so there is nothing to borrow for. */
export function buildingLeft(state: RailGameState, railroad: string): number {
  return state.projects.filter((p) => p.railroad === railroad && p.spec?.contractor !== GENERAL).reduce((s, p) => s + p.cost - p.spent, 0);
}

/** The terms on which a company could sell bonds today. */
export function bondTerms(state: RailGameState, railroad: string, amount: number, wholeLines = false): BondOffer | null {
  const inputs = bondInputs(state, railroad, amount);
  // Bonds paid out as the work goes are judged against the whole of the lines building, as if sold the day the contracts were let.
  if (inputs && wholeLines) inputs.buildingLeft = state.projects.filter((p) => p.railroad === railroad && p.stage === 'building' && p.spec?.contractor !== GENERAL).reduce((s, p) => s + p.cost, 0);
  return inputs ? bondOffer(inputs) : null;
}

/** Whether a banking house is in business: by its own books where the houses keep them (bankBooks.ts), and by its dates elsewhere. */
export function bankDoing(state: RailGameState, bank: (typeof BANKS)[number]): boolean {
  const shut = houseShut(state, bank.id);
  return shut === undefined ? bankOpen(bank, state.year, state.month) : !shut && (bank.from === undefined || state.year * 12 + state.month >= bank.from);
}

/** What each banking house would offer for this issue; null where a house won't take it. */
export function bankOffers(state: RailGameState, railroad: string, amount: number): { bank: (typeof BANKS)[number]; offer: BankOffer | null }[] {
  const inputs = bondInputs(state, railroad, amount);
  return BANKS.filter((bank) => (bank.scenario ?? 'trunk-lines-1865') === marketOf(state.scenarioId)).map((bank) => ({ bank, offer: inputs ? bankOffer(bank, inputs, state.year, state.month, bankDoing(state, bank)) : null }));
}

export function bondInputs(state: RailGameState, railroad: string, amount: number): Parameters<typeof bondOffer>[0] | null {
  const c = state.companies[railroad];
  if (!c || inDisgrace(c, state.year)) return null;
  const t = trailing(c.results);
  // In the month it is chartered, a road of yours borrows on your name and its first line.
  const charter = charterBondLimit(state, railroad);
  const credit = creditOf(state, railroad);
  return ({
    operatingIncome: t.gross - t.expenses,
    bondInterest: c.bondInterest,
    amount,
    market: state.market,
    buildingLeft: buildingLeft(state, railroad),
    constructionBonds: c.constructionBonds,
    crunch: state.creditCrunch > 0,
    premium: c.controller === PLAYER ? notorietyPremium(state) * premiumTrait(state) + bondTrait(state) - treasurerDiscount(c) - federalBondDiscount(state) - houseDiscount(state, railroad) : 0,
    room: charter === null ? bondRoom(c) : Math.max(bondRoom(c), charter - c.bonds),
    capital: c.shares * parOf(c),
    debt: c.bonds,
    ...(charter === null ? {} : { charter }),
    ...(credit ? { credit } : {}),
  });
}

/** What the house that sold an issue would offer to refund it with, on today's terms, or null if it would not. */
export function refundOffer(state: RailGameState, railroad: string, issue: BondIssue, due: number): BankOffer | null {
  const c = state.companies[railroad];
  const bank = bankById(issue.bank);
  const inputs = bondInputs(state, railroad, 0);
  if (!c || !bank || !inputs) return null;
  // The old bonds are paid off with the new, so they are not counted twice.
  const credit = inputs.credit ? { credit: { ...inputs.credit, debt: inputs.credit.debt - due } } : {};
  return bankOffer(bank, { ...inputs, ...credit, amount: due, bondInterest: c.bondInterest - due * issue.rate, debt: c.bonds - due }, state.year, state.month, bankDoing(state, bank));
}

/** Sinking-fund payments each month, and principal repaid or refunded when an issue falls due. */
export function bondsMonth(state: RailGameState, news: RailNews[]): void {
  const world = worldOf(state);
  refundWarnings(state, news);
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
      const offer = refundOffer(state, id, issue, due);
      if (offer) {
        c.bondInterest += due * (offer.rate - issue.rate);
        c.treasury -= due * offer.commission;
        Object.assign(issue, { rate: offer.rate, year: state.year + offer.term, sinking: offer.sinking });
        news.push({ kind: 'finance', text: `${bank!.name} refunds ${coin(due)} of ${short} bonds falling due, in new bonds at ${(offer.rate * 100).toFixed(1)}% to ${issue.year}.` });
      } else {
        retire(issue, due);
        // A director's loan is paid back to you; its own month says so.
        if (isDirectorLoan(issue)) continue;
        news.push({ kind: 'finance', text: issue.lender && !bank ? `${coin(due)} the ${short} owes ${issue.bank === 'street' ? 'on the Street' : issue.bank === 'resold' ? 'the holders of your old note' : issue.lender} falls due, and the road pays it out of the treasury.` : `${coin(due)} of ${short} bonds fall due and ${bank?.name ?? 'the bankers'} will not refund them. The road pays the principal out of the treasury.` });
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
  if (total * PAR < MIN_FOUNDING_CAPITAL) return `A charter needs at least ${(MIN_FOUNDING_CAPITAL / PAR).toLocaleString('en-US')} shares, ${coin(MIN_FOUNDING_CAPITAL)} of capital, since less could hardly build a line.`;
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
  let worth = state.cash - (state.marginLoan ?? 0) - (state.personalLoan ?? 0) - (state.interest?.advance ?? 0) - houseOwes(state) - backersCapital(state) + possessionsValue(state);
  for (const [id, n] of Object.entries(state.holdings)) worth += n * (state.companies[id] ? markPrice(state.companies[id]!) : 0);
  return worth + poolStakes(state) + schemeStakes(state) + exchangeWorth(state) + railShortsWorth(state) + loansOutWorth(state) + directorLoansOwed(state) + brokerWorth(state) + shellWorth(state) + industriesWorth(state) + shippingWorth(state) + otherFirmsWorth(state) + bondsWorth(state) + lotsWorth(state) + holdingStockWorth(state) + ventureWorth(state) + frozenWorth(state);
}

/** The gap between what the dealers bid for a share and what they ask, as a share of the price: half of it is paid on each side. */
export const SPREAD = 0.01;
/** A thinly held new road is dealt in wider. */
export const THIN_SPREAD = 0.03;

/**
 * Your own dealing in a stock since the market last moved: the price it stood at
 * before you began and the shares you have bought, less those sold, since. The
 * price follows your dealing along one curve, so selling back what you bought
 * walks it back to where it was, however the lots were cut: no round trip made
 * while the clock stands still can beat the price you started from. The tape is
 * thrown away whenever time moves prices, so what you did is then just the price.
 */
export interface Tape {
  base: number;
  net: number;
  /** Net shares bought by rival market participants, not the player. */
  external?: number;
  /** The impact a share has, against the float, when the tape was begun. */
  k: number;
}

/** A stock as the tape sees it: a railroad, or an industrial firm's shares made up in the same shape (firmMarket.ts). */
export type Stock = Pick<CompanyState, 'shares' | 'price'> & Partial<Pick<CompanyState, 'tape' | 'founded' | 'openMonths'>>;

export const round8 = (p: number) => Math.max(0.125, Math.round(p * 8) / 8);

function impactRate(company: Stock): number {
  // A new road is thinly held and seldom traded until the Street has seen a year of its earnings.
  const float = Math.max(1, company.shares * FLOAT_SHARE * (thin(company) ? THIN_FLOAT : 1));
  return MARKET_IMPACT / float;
}

/** The tape a trade now would walk along: the one standing, or a new one at the quoted price if the price has moved since. */
function tapeOf(company: Stock): Tape {
  const k = impactRate(company);
  const t = company.tape;
  if (t && t.k === k && round8(t.base * Math.exp(k * t.net)) === company.price) return t;
  return { base: company.price, net: 0, k };
}

/** What a trade comes to at the tape before fees, and the price it leaves. */
function walk(company: Stock, shares: number, side: 'buy' | 'sell'): { gross: number; end: number; tape: Tape } {
  const t = tapeOf(company);
  const q1 = t.net + (side === 'buy' ? shares : -shares);
  const p0 = t.base * Math.exp(t.k * t.net);
  const end = t.base * Math.exp(t.k * q1);
  const gross = shares <= 0 ? 0 : t.k * shares < 1e-9 ? p0 * shares : Math.abs(end - p0) / t.k;
  return { gross, end, tape: { ...t, net: q1 } };
}

/** What your shares count for in your fortune: the price, but not what your own buying since the market last moved has put on it. */
export function markPrice(company: Stock): number {
  const t = company.tape;
  if (!t || tapeOf(company) !== t) return company.price;
  // The player's own price impact is not wealth. Actual rival buying is
  // external market demand and must be recognized without legitimizing
  // the player's preceding self-induced price rise.
  const externalMark = t.external ? round8(t.base * Math.exp(t.k * t.external)) : t.base;
  return Math.min(company.price, externalMark);
}

/** Clear every tape: time has moved prices. */
export function closeTapes(state: RailGameState): void {
  for (const c of Object.values(state.companies)) delete c.tape;
}

/** Average price per share a trade would fill at, after its own impact, before the spread and commission. */
export function fillPrice(company: Stock, shares: number, side: 'buy' | 'sell'): number {
  if (shares <= 0) return company.price;
  return walk(company, shares, side).gross / shares;
}

/** Commission and half the dealers' spread: what each side of a trade pays, as a share of its money. */
export function dealingCost(company: Stock): number {
  return COMMISSION + (thin(company) ? THIN_SPREAD : SPREAD) / 2;
}

export function buyCost(company: Stock, shares: number): number {
  return walk(company, shares, 'buy').gross * (1 + dealingCost(company));
}

export function sellProceeds(company: Stock, shares: number): number {
  return walk(company, shares, 'sell').gross * (1 - dealingCost(company));
}

/** Print a trade on the tape: the price moves the whole way the trade took it. Mutates the company. */
export function printTrade(company: Stock, shares: number, side: 'buy' | 'sell', external = false): void {
  if (shares <= 0) return;
  const { end, tape } = walk(company, shares, side);
  company.price = round8(end);
  if (external) tape.external = (tape.external ?? 0) + (side === 'buy' ? shares : -shares);
  company.tape = tape;
}

function rates(state: RailGameState): Rates {
  const out: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) out[id] = c.rateIndex;
  return out;
}

function noise(rng: Rng): FreightNoise {
  const out = {} as FreightNoise;
  // Iron goes with the merchandise, and draws no luck of its own.
  for (const f of FREIGHTS) if (f !== 'iron') out[f] = Math.max(0.8, 1 + 0.04 * rng.gaussian());
  return out;
}

/** The crop sets how much grain there is to carry. */
function grainNoise(n: FreightNoise, grain: number): FreightNoise {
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
  return railFrontier(state.year, isMania(state.scenarioId) ? null : steelYear());
}

/** What each budget does to a road's plant this month, and what it costs. Board roads replace as things wear out, or make do when the till is empty. */
function renewals(state: RailGameState, id: string, miles: number): { equipment: Budget; facilities: Budget; cost: number; works: number } {
  const c = state.companies[id]!;
  const mine = c.controller === PLAYER;
  const broke = c.treasury - postedLocal(state, id) - postedConstruction(state, id) < 0;
  const equipment: Budget = mine ? asBudget(c.equipment) : broke ? 0 : 1;
  const facilities: Budget = mine ? asBudget(c.facilities) : broke ? 0 : 1;
  const tech = c.tech ?? plantOf(state, id).tech;
  const works = budgetCost('facilities', facilities, miles, state.costLevel, behind(tech, FACILITIES_PARTS, state.year));
  const cost = budgetCost('equipment', equipment, miles, state.costLevel, behind(tech, EQUIPMENT_PARTS, state.year)) + works;
  return { equipment, facilities, cost, works };
}

/** What each budget does to each road's plant this month. */
export function monthBudgets(state: RailGameState, world: World = worldOf(state)): Record<string, ReturnType<typeof renewals>> {
  const { network } = world;
  return Object.fromEntries(Object.keys(state.companies).map((id) => [id, renewals(state, id, network.railroads.has(id) ? routeMiles(network.railroads.get(id)!) : 0)]));
}

/** Operating inputs shared by the monthly engine and the daily ledger.
 * The daily slice never evaluates through-traffic routes or contract shipments. */
function localInputs(state: RailGameState, world: World, plants: Record<string, Plant>): LocalRateInput & { delay: Record<string, number> } {
  const { scenario, network } = world;
  const places = londonPlaces(state, network);
  // Last month's traffic decides how crowded each road's single track is now.
  const delay = Object.fromEntries(Object.keys(state.companies).map((id) => [id, network.railroads.has(id) ? roadDelay(state.density, network.railroads.get(id)!, plants[id]!.capacity) : 0]));
  return {
    network,
    year: state.year,
    month: state.month,
    years: state.year - scenario.startYear + (state.month - 1) / 12,
    growth: trafficGrowth(state),
    economy: state.economy,
    costLevel: state.costLevel,
    scale: state.eraScale ?? 1,
    rateLevel: rateDrift(state, state.year - scenario.startYear),
    shippers: shipperTerms(state),
    costMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, conditionCost(c.condition) * houseSaving(state, id) * wageCostFactor(c) * regionalPay(roadWage(state, id)) * doubleTrackSaving(network.railroads.get(id)!) * runningCostFactor(c) * worksCostFactor(state, id) * federalCostFactor(state) * stateLawCostFactor(state, id) * (c.controller === PLAYER ? runningTrait(state) : 1) * (1 + DELAY_COST * (delay[id] ?? 0)) * fuelFactor(plants[id]!.tech, plants[id]!.rails, scenario.startYear) * ruinService(state, id) * electricSaving(state, network, id)])),
    delay,
    ...(state.interest?.london ? { termini: terminiAt(state) } : {}),
    ...(state.interest?.tubes ? { power: londonPower(state) } : {}),
    ...(state.interest?.docks ? { dues: withBuses(dockDues(state), state) } : {}),
    disruption: (() => {
      const riot = new Set(riotRoads(state, world.network));
      return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, strikeEffect(c.strike) * (riot.has(id) ? RIOT_WORK : 1)]));
    })(),
    service: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, serviceFactor(c, state.month) * dilapidation(c.condition) * crossingService(state, id, network) * ruinService(state, id) * warService(state, id) * saleService(state, id)])),
    boost: state.facilities?.length || state.press?.booms?.length || Object.keys(state.germany?.coal ?? {}).length || state.germany?.light || state.germany?.canal || state.japan?.electric || state.japan?.light || places.length || state.interest?.race?.fame || state.interest?.great?.partners || state.interest?.tunnel?.open ? Object.fromEntries(Object.keys(state.companies).map((id) => [id, northward(state, id, wellPlaced(places, id, newWays(state, network, id, pfennigs(state, id, boomed(worksBoost(state, network, id), pressBoost(state, id))))))])) : undefined,
  };
}

/** Cache only the pure local rate calculation, keyed by all of its computed
 * inputs, network identity and player revenue modifiers. Recompute on a
 * changed material input; cash payments and stock prices alone are irrelevant. */
let lastLocalRates: { network: Network; key: string; rates: Record<string, LocalOperatingRate> } | undefined;
export function localMonthlyRates(state: RailGameState): Record<string, LocalOperatingRate> {
  const world = worldOf(state);
  const plants = Object.fromEntries(Object.keys(state.companies).map(id => [id, plantOf(state, id, world)]));
  const { network, ...inputs } = localInputs(state, world, plants);
  const level = difficultyOf(state).revenue * revenueTrait(state);
  const levels = Object.fromEntries(Object.entries(state.companies).map(([id,c]) => [id, c.controller === PLAYER ? level : 1]));
  const key = JSON.stringify([inputs, levels]);
  if (lastLocalRates?.network === network && lastLocalRates.key === key) return lastLocalRates.rates;
  const rates = Object.fromEntries(world.scenario.railroads.map(rr => [rr.id, localOperatingRate({ network, ...inputs }, rr, levels[rr.id] ?? 1)]));
  lastLocalRates = { network, key, rates };
  return rates;
}

/** How the month's grain, coal and iron answer to the regional markets and to the state of the track. */
function bulkInput(state: RailGameState, { scenario, network }: World, plants: Record<string, Plant>, usual = false): BulkInput | undefined {
  if (!hasRegionMarkets(state)) return undefined;
  const pulls = lanePulls(state, network, usual);
  const region = (city: string) => regionOf(state, city, network);
  const broken: Record<string, number> = {};
  const brokenBy: Record<string, 'bridge' | 'flood'> = {};
  if (state.crossings?.some((x) => x.out)) for (const rr of scenario.railroads) for (const x of crossingsOf(state, rr.id, network)) {
    if (!x.out) continue;
    for (const seg of rr.segments) if (seg.from === x.from && seg.to === x.to) for (const k of segmentKeys(rr.id, seg)) { broken[k] = HIRED_BOATS; brokenBy[k] = 'bridge'; }
  }
  // High water leaves the track along the river passable for part of the month.
  const wet = new Set((usual ? [] : floodsNow(state)).flatMap((r) => r.towns));
  if (wet.size) for (const rr of scenario.railroads) for (const seg of rr.segments) {
    if (wet.has(seg.from) || wet.has(seg.to)) for (const k of segmentKeys(rr.id, seg)) if (FLOOD_PASS < (broken[k] ?? 1)) { broken[k] = FLOOD_PASS; brokenBy[k] = 'flood'; }
  }
  return {
    region,
    lanes: pulls,
    pull: (from, to, freight) => (freight === 'grain' && inCotton(state, network.cities.get(from)) ? 1 : pulls[freight]?.[`${region(from)}>${region(to)}`] ?? 1),
    limit: trackLimits(scenario.railroads, (id) => plants[id]?.capacity ?? 1),
    broken,
    brokenBy,
  };
}

/** A lost bridge turns grain, coal and iron away ton by ton, so the road's general loss from it is given back on them. */
function bulkBoost(state: RailGameState, network: Network, boost: OperateInput['boost']): OperateInput['boost'] {
  if (!state.crossings?.some((x) => x.out)) return boost;
  const out = { ...boost };
  for (const id of network.railroads.keys()) {
    const k = lostBridges(state, id, network);
    if (k < 1) out[id] = { ...out[id], grain: (out[id]?.grain ?? 1) / k, coal: (out[id]?.coal ?? 1) / k, iron: (out[id]?.iron ?? 1) / k };
  }
  return out;
}

/** The harvest's weight on the grain traffic. Where there are regional markets they carry it. */
export function harvestTrade(state: RailGameState): number {
  return hasRegionMarkets(state) ? 1 : grainTrade(state);
}

/** Everything a month of operations is given, from the roads' plant and the month's wobble in trade. With `usual` the regional markets and the ice are as they commonly are. */
export function monthInput(state: RailGameState, world: World, plants: Record<string, Plant>, budgets: Record<string, ReturnType<typeof renewals>>, freightNoise: FreightNoise, usual = false): OperateInput {
  const { network, flows } = world;
  const local = localInputs(state, world, plants);
  const bulk = bulkInput(state, world, plants, usual);
  const rails = renewalPrice(state);
  return {
    ...local,
    ...(bulk ? { bulk, boost: bulkBoost(state, network, local.boost) } : {}),
    flows,
    rates: rates(state),
    mix: tradeMix(state),
    noise: freightNoise,
    appeal: Object.fromEntries(Object.keys(state.companies).map((id) => [id, appealFactor(plants[id]!.tech, plants[id]!.rails, state.year)])),
    range: Object.fromEntries(Object.keys(state.companies).map((id) => [id, plants[id]!.range])),
    renewal: Object.fromEntries(Object.keys(state.companies).map((id) => [id, budgets[id]!.cost])),
    worksUpkeep: state.facilities?.length ? Object.fromEntries(Object.keys(state.companies).map((id) => [id, worksUpkeep(state, network, id)])) : undefined,
    upkeepMultiplier: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, upkeepFactor(c) * gaugeUpkeep(state, network.railroads.get(id)?.gauge) * safetyUpkeep(c) * ruinService(state, id) * rails * regionalUpkeep(roadWage(state, id))])),
    // Floating debt and bonds stand as they did before this month's earnings and building.
    interest: Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, (Math.max(0, c.bondInterest - postedPaper(state, id).interest) + Math.max(0, -(c.treasury - postedLocal(state, id) - postedConstruction(state, id))) * FLOATING_RATE * interestLevel(state)) / 12])),
    shipments: state.industries?.length || state.rivalWorks?.length ? [...(state.industries?.length ? industryShipments(state, world) : []), ...rivalShipments(state, world)] : undefined,
    rebates: state.rebates?.deals.length || state.freight?.deals.length || state.freight?.eveners.length ? [...rebateDeals(state), ...freightDeals(state)] : undefined,
    tolls: tollRates(state),
    water: usual && bulk ? usualOpen(state.scenarioId, state.month) : openShare(state),
  };
}

/** Runs one month of operations and records the results on each company. An estimate runs the `usual` month, for this one's strike or crop is no guide to a year. */
export function operate(state: RailGameState, rng: Rng, usual = false): void {
  // Through routes, shipments and nonlocal upkeep are still monthly. Track
  // that opened in this period carries local traffic prospectively (the daily
  // ledger), but must not earn a whole month of through revenue retroactively.
  const current = state.constructionAccrual && state.built.some(b => b.openedOn?.year === state.year && b.openedOn.month === state.month);
  const world = current ? worldOf({ ...state, built: state.built.filter(b => b.openedOn?.year !== state.year || b.openedOn.month !== state.month) }) : worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) c.tech ??= plantOf(state, id, world).tech;
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const budgets = monthBudgets(state, world);
  const markets = readyMarkets(state, world.network);
  const input = monthInput(state, world, plants, budgets, grainNoise(noise(rng), harvestTrade(state)), usual);
  // The roads you run have their every shipment kept.
  const yours = new Set(Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER));
  const traffic = operateMonth({ ...input, detail: yours });
  const accrued = state.operatingAccrual;
  if (accrued && (accrued.year !== state.year || accrued.month !== state.month || accrued.days !== daysIn(state.year, state.month))) throw new Error('Cannot settle an incomplete daily operating ledger.');
  recordRebates(state, traffic.rebates);
  if (state.freight && traffic.rebates) recordFreight(state, traffic.rebates.slice(state.rebates?.deals.length ?? 0));
  if (traffic.tolls && !usual) keepTolls(state, traffic.tolls);
  if (markets && traffic.bulk) for (const good of GOODS) {
    // The markets settle later in the month, and find what the roads could not move still waiting.
    keepLate(state, markets.goods[good], good, traffic.bulk.lanes[good] ?? {}, input.bulk?.lanes?.[good] ?? {});
    keepRailed(markets.goods[good], traffic.bulk.lanes[good] ?? {});
    markets.goods[good].waiting = Object.fromEntries(Object.entries(traffic.bulk.lanes[good] ?? {}).filter(([, [want, left]]) => left > 0.001 * want).map(([k, [want, left]]) => [k, Math.round((left / want) * 10000) / 10000]));
  }
  const level = difficultyOf(state).revenue * revenueTrait(state);
  for (const [id, result] of Object.entries(traffic.results)) {
    const c = state.companies[id]!;
    const works = budgets[id]!.works;
    const roadLevel = c.controller === PLAYER ? level : 1;
    const scaled = { ...(roadLevel !== 1 ? scaleRevenue(result, roadLevel) : result), ...(works ? { renewalWorks: works } : {}) };
    // The local slice is replaced, never layered over the legacy local result.
    // Other receipts, fixed costs, debt and settlement stages are still monthly.
    const local = accrued?.roads[id];
    const rounded = roundResult(accrued ? reconcileLocalResult(scaled, localOperatingRate(input, world.network.railroads.get(id)!, roadLevel), local) : scaled);
    c.results.push(rounded);
    c.treasury += rounded.net - (local?.posted ?? 0);
    if (c.results.length > HISTORY) c.results.splice(0, c.results.length - HISTORY);
    c.topFlows = (traffic.topFlows[id] ?? []).map(flow => ({ ...flow, revenue: flow.revenue * roadLevel }));
    if (yours.has(id)) {
      const along = traffic.stretches?.[id];
      keepCarriage((state.carriage ??= {}), id, (traffic.flows?.[id] ?? []).map((flow) => ({ ...flow, revenue: flow.revenue * roadLevel })), c.results,
        along && { ...along, cost: accrued ? (local?.runningCost ?? 0) + (local?.wear ?? 0) : along.cost });
    }
    if (traffic.bulk) {
      c.bulk = Object.fromEntries(Object.entries(traffic.bulk.roads[id] ?? {}).map(([f, t]) => [f, t.map(Math.round)]));
      const turned = keptTurned(traffic.bulk.turned?.[id]);
      if (turned) c.turned = turned;
      else delete c.turned;
    }
    if (traffic.through) keepThrough(c, traffic.through[id], c.controller === PLAYER ? level : 1);
    if (traffic.handed?.[id]) c.handed = Object.fromEntries(Object.entries(traffic.handed[id]!).map(([k, v]) => [k, Math.round(v * (state.companies[k]?.controller === PLAYER ? level : 1))]));
    else delete c.handed;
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
  // Consume the complete ledger only after the monthly result and residual
  // have been committed. Never carry a posted balance into a new month.
  if (accrued) {
    delete state.operatingAccrual;
    delete state.clock.operations;
  }
}

/** Add a month to the road's record of traffic over the map's edge, by the road that carries it there. */
function keepThrough(c: CompanyState, month: Record<string, number> | undefined, level: number): void {
  const keys = new Set([...Object.keys(c.through ?? {}), ...Object.keys(month ?? {})]);
  if (!keys.size) return;
  const out: Record<string, number[]> = {};
  for (const k of [...keys].sort()) {
    const row = [...(c.through?.[k] ?? []), Math.round((month?.[k] ?? 0) * level)].slice(-12);
    if (row.some((x) => x > 0)) out[k] = row;
  }
  if (Object.keys(out).length) c.through = out;
  else delete c.through;
}

/** What a road earned last month and over the last twelve on traffic handed over the edge by each road. */
export function throughOf(c: CompanyState): { road: string; month: number; year: number }[] {
  return Object.entries(c.through ?? {}).map(([road, row]) => ({ road, month: row[row.length - 1] ?? 0, year: row.reduce((s, x) => s + x, 0) })).sort((a, b) => b.year - a.year);
}

/** A month's earnings with the revenue scaled, as the difficulty level asks; the shortfall comes off the net. */
function scaleRevenue(r: MonthResult, k: number): MonthResult {
  const revenue = { ...r.revenue };
  for (const f of Object.keys(revenue) as (keyof typeof revenue)[]) revenue[f]! *= k;
  const lost = r.gross * (1 - k);
  return { ...r, revenue, gross: r.gross - lost, net: r.net - lost };
}

/** Whole dollars keep the save small. */
function roundResult(r: MonthResult): MonthResult {
  const revenue = { ...r.revenue };
  for (const k of Object.keys(revenue) as (keyof typeof revenue)[]) revenue[k] = Math.round(revenue[k]!);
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

/** What a British board keeps in the bank for each share, and how much of the rest it hands out each half-year. */
const IDLE_PURSE = 15;
const IDLE_PAID = 0.08;

/** After June and December: publish the half-year's accounts and declare a dividend. */
export function closeHalf(state: RailGameState, news: RailNews[]): void {
  const half: 1 | 2 = state.month === 6 ? 1 : 2;
  const { scenario } = worldOf(state);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    const t = trailing(c.results, 6);
    const eps = (t.net / c.shares) * cookFactor(c);
    const leased = leaseDividend(state, rr.id);
    let dividend = leased !== null ? leased : c.receivership > 0 || (c.divEnjoined?.months ?? 0) > 0 || c.crown || (!c.managed && inTrust(state, c)) ? 0 : c.controller === PLAYER && c.parRate !== undefined ? Math.round(PAR * c.parRate * 50) / 100 : Math.max(0, Math.floor(eps * c.payout * 2) / 2);
    // A careful board pays only what it has in the bank. You may borrow to pay.
    if (c.controller !== PLAYER && leased === null) {
      dividend = Math.min(dividend, Math.max(0, Math.floor((c.treasury / c.shares) * 2) / 2));
      // And a road whose bondholders take most of what it earns pays its shareholders little or nothing, the more so in hard times.
      const cover = t.interest > 0 ? (t.net + t.interest) / t.interest : 99;
      const tight = state.creditCrunch > 0 || state.economy < 0.96 ? HARD_TIMES_COVER : 0;
      if (cover < THIN_COVER + tight) dividend = 0;
      else if (cover < SLIM_COVER + tight) dividend = Math.floor(dividend) / 2;
      // English shareholders live on their dividends and will not see a company sit on its money for sixty years.
      if (isInterest(state.scenarioId) && dividend > 0) dividend += Math.floor(Math.max(0, c.treasury / c.shares - dividend - IDLE_PURSE) * IDLE_PAID * 2) / 2;
    }
    if (c.guaranteed) dividend = state.japan ? treasuryPays(state, rr.id, dividend) : makeGood(state, rr.id, dividend);
    if (state.japan) dividend = lidded(state, rr.id, dividend);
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
    for (const [who, n] of Object.entries(c.stakes)) if (who !== BOARD && who !== CROWN && dividend > 0) baronDividend(state, who, n * dividend);
    if (state.worthHistory.length > 0 && before > 0 && Math.abs(c.dividend - before) / before >= 0.25) {
      news.push({ kind: 'dividend', text: `The ${rr.name} ${c.dividend > before ? 'raises' : 'cuts'} its dividend to ${coin(c.dividend, 2)} a share a year, from ${coin(before, 2)}.` });
    } else if (state.worthHistory.length > 0 && before > 0 && c.dividend === 0) {
      news.push({ kind: 'dividend', text: `The ${rr.name} passes its dividend.` });
    }
  }
}

/** Coal hauled at a pfennig brings less a ton, and in time many more tons (coalRate.ts). */
function pfennigs(state: RailGameState, id: string, boost: Partial<Record<RevenueSource, number>>): Partial<Record<RevenueSource, number>> {
  return haulsAtPfennig(state, id) ? { ...boost, coal: (boost.coal ?? 1) * coalReceipts(state, id) } : boost;
}

/** Light railways bring a road the trade of the villages behind its stations, wires bring it people, buses take some of them away again, and a canal beside it takes some of its coal and grain. */
function newWays(state: RailGameState, network: Network, id: string, boost: Partial<Record<RevenueSource, number>>): Partial<Record<RevenueSource, number>> {
  const light = state.germany?.light || state.japan?.light ? lightTrade(state, network, id) : 1;
  const wires = state.japan?.electric ? electricBoost(state, network, id) : null;
  const buses = state.japan ? busTrade(state, network, id) : null;
  const war = state.japan ? warTrade(state) : null;
  for (const by of [wires, buses, war]) if (by) boost = { ...boost, ...Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v * (boost[k as RevenueSource] ?? 1)])) };
  const left = canalLeaves(state, network, id);
  if (light === 1 && !left) return boost;
  const all = boomed(boost, light);
  return left ? { ...all, coal: (all.coal ?? 1) * left.coal, grain: (all.grain ?? 1) * left.grain } : all;
}

/** A company's terminus in London brings it passengers, or sends them to the others. */
function wellPlaced(places: readonly LondonPlace[], id: string, boost: Partial<Record<RevenueSource, number>>): Partial<Record<RevenueSource, number>> {
  const at = places.find((x) => x.road === id);
  return at ? { ...boost, passengers: (boost.passengers ?? 1) * at.passengers, local: (boost.local ?? 1) * at.local } : boost;
}

/** What the companies' docks leave them, and the omnibuses the one that has those. */
function withBuses(dues: Record<string, number>, state: RailGameState): Record<string, number> {
  for (const [road, sum] of Object.entries(busDues(state))) dues[road] = (dues[road] ?? 0) + sum;
  return dues;
}

/** What a race to the North, the Forth Bridge and a tunnel to France do to the companies that had a hand in them. */
function northward(state: RailGameState, id: string, boost: Partial<Record<RevenueSource, number>>): Partial<Record<RevenueSource, number>> {
  const fame = raceLift(state, id);
  const forth = forthLift(state, id);
  const france = tunnelLift(state, id);
  if (fame === 1 && !forth && !france) return boost;
  return { ...boost, passengers: (boost.passengers ?? 1) * fame * (forth?.passengers ?? 1) * (france?.passengers ?? 1), ...(forth || france ? { merchandise: (boost.merchandise ?? 1) * (forth?.merchandise ?? 1) * (france?.merchandise ?? 1) } : {}) };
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

/** How far a share moves toward its fair price in a month. */
export const RAIL_PULL = 0.25;

export function movePrices(state: RailGameState, rng: Rng): void {
  closeTapes(state);
  // Weeks already traded on the exchange this month have done part of the month's moving.
  const weeks = state.exchange?.week ?? 0;
  const pull = RAIL_PULL - RAIL_WEEK_PULL * weeks;
  const noise = 0.025 * Math.sqrt(1 - 0.25 * weeks);
  for (const [id, c] of Object.entries(state.companies)) {
    // The buyers a split brought in have mostly bought within half a year.
    if (c.splitBuzz) c.splitBuzz = c.splitBuzz < 0.005 ? undefined : c.splitBuzz * SPLIT_BUZZ_FADE;
    if (c.splitBuzz === undefined) delete c.splitBuzz;
    const fair = fairPrice(c, state.market);
    const shake = c.price * noise * noiseScale(state, id) * (state.sandbox?.volatility ?? 1) * rng.gaussian();
    const next = closelyHeld(state, id) ? fair : c.price + pull * (fair - c.price) + shake;
    // A road waiting on its charter is held near what was paid in until the work is well begun.
    c.price = Math.max(2, Math.round(Math.max(next, holdFloor(state, id)) * 8) / 8);
    c.priceHistory.push(c.price);
    if (c.priceHistory.length > HISTORY) c.priceHistory.splice(0, c.priceHistory.length - HISTORY);
  }
}

export function moveConditions(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const before = state.economy;
  // Conditions drift back to normal, or toward a boom or slump after a big event.
  const e = state.trend?.economy ?? 1;
  const m = state.trend?.market ?? 1;
  state.economy = Math.min(1.15, Math.max(0.72, e + 0.9 * (state.economy - e) + 0.015 * rng.gaussian()));
  state.market = Math.min(1.3, Math.max(0.6, m + 0.85 * (state.market - m) + 0.03 * (state.sandbox?.volatility ?? 1) * rng.gaussian()));
  if (state.trend && --state.trend.months <= 0) state.trend = null;
  if (state.creditCrunch > 0) state.creditCrunch -= 1;
  if (state.worthHistory.length > 0) {
    if (before >= 0.95 && state.economy < 0.95) news.push({ kind: 'market', text: inNation(state.scenarioId, 'Trade is slackening. Freight offerings are down along the trunk lines.', 'Trade is slackening. There is less in the goods sheds on every line.', 'Trade is slackening. Wagons stand idle in every freight yard.', 'Trade is slackening. Rice boats are cheaper than wagons again, and half the freight sheds are empty.') });
    if (before <= 1.05 && state.economy > 1.05) news.push({ kind: 'market', text: isJapan(state.scenarioId) ? 'Business is brisk. The freight sheds are full and there are not wagons enough on any road.' : isGermany(state.scenarioId) ? 'Business is brisk. The freight sheds are full and the roads short of wagons.' : isBritain(state.scenarioId) ? 'Business is brisk. The goods sheds are full and the lines short of wagons.' : 'Business is brisk. The freight houses are full and the roads short of cars.' });
  }
}

/** You set a lever an executive holds: they may resign over it. */
export function noteOverrule(next: RailGameState, railroad: string, lever: Lever): void {
  const quit = overrule(next.companies[railroad]!, lever);
  if (quit) next.news.push({ kind: 'control', text: `${quit} resigns from the ${worldOf(next).network.railroads.get(railroad)!.short}. You have overruled once too often.` });
}

/** What a second track or steel relay would cost on one stretch, after the engineer and the tariff. */
/** The contractor and payment an upgrade or a change of gauge names, checked; older actions name only your company's markup. */
export function contractTermsOf(state: RailGameState, a: { markup?: string; contractor?: string; mix?: PayMix }): ContractTerms | null {
  const contractor = a.contractor ?? (a.markup !== undefined ? 'shell' : 'local');
  const terms: ContractTerms = { contractor, ...(contractor === 'shell' ? { markup: a.markup ?? '5' } : {}), ...(a.mix ? { mix: a.mix } : {}) };
  // A general contractor takes a whole new line or nothing.
  if (termsProblem(terms) || contractor === GENERAL) return null;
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
  return Math.round((upgradeCost(seg.miles, kind, state.year, hilly) * trackPrice(state, kind, [seg.from, seg.to]) * constructionFactor(c) * (c.controller === PLAYER ? buildCostTrait(state) : 1) * TARIFF_FACTOR[state.tariff ?? 'war']) / 1000) * 1000;
}

/** Why this stretch can't be upgraded this way, or null. */
export function upgradeProblem(state: RailGameState, railroad: string, from: string, to: string, kind: Upgrade): string | null {
  const seg = worldOf(state).network.railroads.get(railroad)?.segments.find((s) => (s.from === from && s.to === to) || (s.from === to && s.to === from));
  if (!seg) return 'No such stretch of track.';
  if (kind === 'double' && seg.double) return 'Already double track.';
  if (kind === 'steel' && seg.rail === 'steel') return 'Already laid with steel.';
  if (kind === 'steel' && state.year < steelYear()) return `No mill here rolls steel rails until ${steelYear()}.`;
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

export function divisionOf(state: RailGameState, railroad: string, from: string, to: string): Segment | undefined {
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
  const factor = buildPrice(state) * constructionFactor(c) * (c.controller === PLAYER ? buildCostTrait(state) : 1) * TARIFF_FACTOR[state.tariff ?? 'war'];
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
    if (c.treasury < cost * 0.6 && !fundsTrack(state, id, cost)) continue;
    state.projects.push({ id: `p${state.nextId++}`, railroad: id, owner: c.controller, from: seg.from, to: seg.to, miles: seg.miles, cost, spent: 0, stage: 'building', monthsLeft: 0, spec: { ...DEFAULT_SPEC, double: true }, upgrade: 'double' });
    const name = (x: string) => network.cities.get(x)!.name;
    news.push({ kind: 'building', railroad: id, text: `The ${rr.short} lets contracts for a second track from ${name(seg.from)} to ${name(seg.to)}, ${seg.miles} miles, for ${coin(cost)}. Its single track is full.` });
  }
}

/** In January, the builders' new models, and a word on how far your roads are behind them. */
export function plantNews(state: RailGameState, news: RailNews[]): void {
  if (state.month !== 1) return;
  const { network } = worldOf(state);
  for (const part of TECH_PARTS) {
    const g = newThisYear(part, state.year);
    if (!g || state.year <= startYearOf(state)) continue;
    const yours = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER && c.tech).map(([id]) => network.railroads.get(id)?.short ?? id);
    news.push({ kind: 'advice', tab: 'railroads', text: `In ${PART_LABEL[part].toLowerCase()}, ${g.name} come into use this year. ${g.blurb}${yours.length ? ` Roads that keep the old ${part === 'shops' ? 'works' : part} will fall behind their rivals, and the ${part === 'shops' ? 'chief engineer' : 'superintendent'}'s budget decides how fast ${yours.length === 1 ? `the ${yours[0]}` : 'your roads'} catch up.` : ''}` });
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
 * Pay the contractors for their work: cash from the treasury, bonds at par, new stock at a discount, or a mix.
 * When your own company holds the contract it keeps its margin, in the same paper. A job paid by the day
 * carries what it owes short of a whole share to the next day. Mutates the state.
 */
export function payContract(state: RailGameState, railroad: string, terms: ContractTerms, spend: number, mine = true, daily?: DailyJob): void {
  const c = state.companies[railroad]!;
  // What the contractors will not take in bonds or stock they want in cash.
  const { cash, bonds, stock, bondRate, construction } = contractSplit(state, railroad, terms, spend);
  c.treasury -= cash;
  if (bonds > 0) {
    c.bonds += bonds;
    c.bondInterest += bonds * bondRate;
    if (construction) c.constructionBonds += bonds;
  }
  const general = terms.contractor === GENERAL;
  const each = general ? parOf(c) : Math.max(1, c.price) * CONTRACTOR_STOCK_PRICE;
  const due = stock + (daily?.stockCarry ?? 0);
  const last = !daily || daily.spent >= daily.cost;
  const shares = due > 0 ? (last ? Math.round(due / each) : Math.floor(due / each)) : 0;
  if (daily) {
    if (last || due <= 0) delete daily.stockCarry;
    else daily.stockCarry = due - shares * each;
  }
  c.shares += shares;
  if (general) noteGeneral(state, railroad, shares * each, mine);
  else if (shares > 0) noteStock(state, c, shares);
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
  const pull = mine ? baronFx(state, 'aid') : 1;
  for (const t of boosters) (rng.chance(Math.min(0.98, (state.economy < 0.95 ? AID_PAID - 0.2 : AID_PAID) * pull)) ? paid : reneged).push(t);
  const c = state.companies[railroad ?? state.built[state.built.length - 1]!.railroad]!;
  const amount = Math.round(paid.reduce((s, t) => s + t.population * AID_PER_PERSON, 0) / 1000) * 1000;
  c.treasury += amount;
  if (!mine) return;
  if (amount > 0) news.push({ kind: 'politics', text: `${paid.map((t) => t.name).join(', ')} pay${paid.length === 1 ? 's' : ''} the ${coin(amount)} in aid bonds voted for the ${short} depot${paid.length === 1 ? '' : 's'}.` });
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
  revenue: Revenue;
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
  // This is a prospective full-month estimate, not settlement of the live ledger.
  // Keep the real cash already earned, but not its open accounting cursor.
  delete trial.operatingAccrual;
  delete trial.clock.operations;
  delete trial.constructionAccrual;
  delete trial.clock.construction;
  const { network } = worldOf(trial);
  for (const p of projects) trial.built = [...trial.built, openedSegment(trial, network, p).seg];
  trial.projects = trial.projects.filter((p) => p.railroad !== railroad || p.upgrade);
  const c = trial.companies[railroad]!;
  // A steady rng: the noise it draws is the same every time the sheet is drawn.
  const rng = new Rng(0x5eed);
  // One month in each season stands for its quarter: a third of the work of running all twelve.
  for (let k = 0; k < 12; k++) {
    if (k % 3 === 0) operate(trial, rng, true);
    trial.month = trial.month === 12 ? 1 : trial.month + 1;
    if (trial.month === 1) trial.year += 1;
  }
  const months = c.results.slice(-4);
  const sum = (f: (r: MonthResult) => number) => 3 * months.reduce((t, r) => t + f(r), 0);
  const revenue = {} as Revenue;
  for (const r of months) for (const [k, v] of Object.entries(r.revenue) as [RevenueSource, number][]) revenue[k] = (revenue[k] ?? 0) + 3 * v;
  return { revenue, gross: sum((r) => r.gross), expenses: sum((r) => r.expenses), interest: sum((r) => r.interest), net: sum((r) => r.net) };
}

/**
 * A change of management takes up the work under way on its road: the job becomes the new
 * controller's, and a board (unlike you) lets the contracts on a charter held on paper. Mutates the job.
 */
export function takeUpWork(job: { owner?: string; held?: boolean }, controller: string): void {
  if (controller === PLAYER) delete job.owner;
  else {
    job.owner = controller;
    delete job.held;
  }
}

/** The identical completion transaction is used by the daily and monthly builders. */
function completeNewLine(state: RailGameState, network: Network, p: Project, rng: Rng, news: RailNews[], daily = false): void {
  const c = state.companies[p.railroad]!;
  const rr = network.railroads.get(p.railroad)!;
  const spec = p.spec ?? DEFAULT_SPEC;
  const contractor = contractorById(spec.contractor);
  const mine = (p.owner ?? PLAYER) === PLAYER;
  const name = (id: string) => network.cities.get(id)!.name;
  // The new track joins the line in the state it was built to.
  const oldMiles = routeMiles(rr);
  const built = Math.max(0.2, QUALITY[spec.quality].condition - (1 - contractor.honesty) * 0.2);
  c.condition = (c.condition * oldMiles + built * p.miles) / (oldMiles + p.miles);
  const { seg, onTheWay } = openedSegment(state, network, p);
  state.built.push(daily ? { ...seg, openedOn: dateAt(state) } : seg);
  if (spec.terminal === 'share') openTenancy(state, network, p, news);
  recordCrossings(state, p.railroad, p.from, p.to, spec.crossings, p.junction?.at);
  townAid(state, rng, news, onTheWay, rr.short, mine);
  news.push({ ...(mine ? { pop: 'opened' as const } : {}), kind: 'building', text: p.junction ? `The ${rr.name} opens its spur to ${name(p.to)}, ${p.miles} miles from the junction on its ${name(p.junction.on[0])} and ${name(p.junction.on[1])} line. ${daily ? 'Local trains run from the next day and through trains from next month.' : 'The first trains run next month.'}` : `The ${rr.name} opens its line from ${name(p.from)} to ${name(p.to)}, ${p.miles} miles. ${daily ? 'Local trains run from the next day and through trains from next month.' : 'The first trains run next month.'}` });
  const aid = aidFor(state, p.from, p.to, p.miles, mine);
  if (aid > 0) {
    c.treasury += aid;
    noteStateAid(state, p.from, p.to, p.miles);
    news.push({ kind: 'politics', text: `The towns along the new ${rr.short} line vote ${coin(aid)} in aid bonds, payable to the company.` });
  }
}

/** Once per active month: the old contractor risk, not a daily reroll. */
function reviewConstructionExtras(state: RailGameState, network: Network, p: Project, rng: Rng, news: RailNews[]): void {
  const c = state.companies[p.railroad]!;
  const rr = network.railroads.get(p.railroad)!;
  const name = (id: string) => network.cities.get(id)!.name;
  const contractor = contractorById(p.spec?.contractor);
  // A crooked contractor finds extras the survey never mentioned. A general contractor has put them in already.
  if (contractor.id !== GENERAL && p.spent > 0 && rng.chance((1 - contractor.honesty) * 0.2)) {
    const extra = Math.round((p.cost * (0.03 + rng.next() * 0.05)) / 1000) * 1000;
    p.cost += extra;
    p.padded = (p.padded ?? 0) + extra;
    news.push({ kind: 'building', text: `${contractor.name} send in a bill for extras on the ${rr.short} line to ${name(p.to)}, for rock cuts, culverts and fill the survey never mentioned. It adds ${coin(extra)}.` });
    extrasShock(c, extra, rr.short, news, p.railroad);
  }
}

/** Stable project/month side stream: one cost-overrun review, and a
 * separate completion draw, never daily attempts at a monthly chance. */
function constructionRng(state: RailGameState, p: Project, salt: number): Rng {
  let seed = (state.seed ^ Math.imul(state.year * 12 + state.month, 0x9e3779b1) ^ salt) >>> 0;
  for (const ch of p.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  return new Rng(seed);
}

/** The new management takes a job over where it stands: a road half built is worth nothing until it is finished. */
function carryOnWork(p: Project, c: CompanyState, short: string, from: string, to: string, news: RailNews[]): void {
  if (c.controller === (p.owner ?? PLAYER)) return;
  const mineBefore = (p.owner ?? PLAYER) === PLAYER;
  takeUpWork(p, c.controller);
  const what = p.upgrade ? 'work' : 'line';
  if (mineBefore || !p.owner) news.push({ kind: 'building', railroad: p.railroad, text: c.controller === PLAYER
    ? `You take up the ${short} ${what} from ${from} to ${to} where the old management left it.`
    : `The new management of the ${short} carries on with the ${what} from ${from} to ${to}.` });
}

/** Pay a job's bill, or stop the work when the contractors' credit has run out. True when the work goes on. */
function payTrack(state: RailGameState, p: Project, c: CompanyState, spend: number, short: string, from: string, to: string, news: RailNews[], daily: boolean): boolean {
  const spec = p.spec ?? DEFAULT_SPEC;
  // Contractors give a company credit, but not without end. Paid in paper, they ask no credit.
  const shy = spec.contractor === GENERAL ? generalRefuses(state, p.railroad) : null;
  if (shy) {
    if (!p.stalled) news.push({ kind: 'building', railroad: p.railroad, text: `Work stops on the ${short} line from ${from} to ${to}. The general contractor is paid in the road's stock, and it will not sell.` });
    if (!p.stalled) stallShock(c, short, news, p.railroad);
    p.stalled = true;
    return false;
  }
  const split = contractSplit(state, p.railroad, spec, spend);
  if (split.cash > 0 && split.cash - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
    if (!p.stalled) {
      const paper = [split.refused.bonds && 'bonds', split.refused.stock && 'stock'].filter(Boolean).join(' or ');
      stallShock(c, short, news, p.railroad);
      news.push({ kind: 'building', railroad: p.railroad, text: `Work stops on the ${short} line from ${from} to ${to}. ${paper ? `The contractors will take no more of the road's ${paper}, and want` : 'The contractors want'} paying before they lay another mile.` });
    }
    p.stalled = true;
    return false;
  }
  if (p.stalled) news.push({ kind: 'building', railroad: p.railroad, text: `The contractors are back at work on the ${short} line to ${to}.` });
  p.stalled = false;
  p.spent += spend;
  // The iron market counts the rails as they go down.
  if (p.cost > 0 && spend > 0) {
    const laid = (state.railsLaid ??= {});
    laid[p.from] = (laid[p.from] ?? 0) + (p.miles * Math.min(spend, p.cost)) / p.cost;
  }
  payContract(state, p.railroad, spec, spend, (p.owner ?? PLAYER) === PLAYER, daily ? p : undefined);
  c.invested += spend;
  return true;
}

/** What a track job costs in a month at the pace its contractor keeps. */
export const monthlyBill = (p: Project): number => (p.months ? Math.ceil(p.cost / p.months) : Math.round((p.cost * buildPace(p.spec)) / Math.max(1, p.miles)));

/**
 * Pay for one elapsed day of building: track, second tracks and steel, depots,
 * works, bridges and changes of gauge, in cash or in paper. New track opens on
 * the day it is finished. All else goes into service at the month's end, so a
 * month's through traffic never runs over what was not there. The notices
 * returned are stamped by the scheduler with the day.
 */
export function accrueConstructionDay(state: RailGameState): { state: RailGameState; news: RailNews[] } {
  const old = state.constructionAccrual;
  if (state.clock.construction === 'daily' && !old) throw new Error('Missing daily construction ledger.');
  if (!constructionEnabled(state)) return { state, news: [] };
  const length = daysIn(state.year, state.month);
  const day = state.clock.day;
  if (day < 1 || day > length || (old ? old.year !== state.year || old.month !== state.month || old.days !== day - 1 : day !== 1)) throw new Error('Daily construction ledger date mismatch.');
  const news: RailNews[] = [];
  const ledger: ConstructionAccrual = { ...old, year: state.year, month: state.month, days: day, roads: { ...old?.roads } };
  // Avoid copying the whole game on a day with nothing to build.
  const going = (railroad: string) => !!state.companies[railroad] && !state.companies[railroad]!.receivership;
  const owed = (j: { railroad: string; cost: number; spent: number }) => going(j.railroad) && j.spent < j.cost;
  const busy = state.projects.some((p) => p.stage === 'building' && !p.held && going(p.railroad)) ||
    !!state.works?.some(owed) || !!state.bridgeWorks?.some(owed) || !!state.regauges?.some(owed);
  const next = busy ? structuredClone(state) : { ...state };
  next.clock = { ...next.clock, construction: 'daily' };
  next.constructionAccrual = ledger;
  if (!busy) return { state: next, news };
  const billing = { days: length };
  const keep: Project[] = [];
  const completed = new Set<string>();
  const period = next.year * 12 + next.month;
  for (const p of next.projects) {
    const c = next.companies[p.railroad];
    if (p.stage !== 'building' || !c || c.receivership > 0) { keep.push(p); continue; }
    const { network } = worldOf(next);
    const rr = network.railroads.get(p.railroad)!;
    const from = network.cities.get(p.from)!.name, to = network.cities.get(p.to)!.name;
    carryOnWork(p, c, rr.short, from, to, news);
    if (p.held || (p.upgrade && p.spent >= p.cost)) { keep.push(p); continue; }
    if (p.workReview !== period) {
      reviewConstructionExtras(next, network, p, constructionRng(next, p, 0x4255494c), news);
      p.workReview = period;
    }
    const { spend, carry } = billDue(p, monthlyBill(p), billing);
    // A day the road cannot pay for earns neither progress nor extra work later.
    if (spend > 0 && !payTrack(next, p, c, spend, rr.short, from, to, news, true)) { keep.push(p); continue; }
    p.workCarry = carry;
    if (p.spent >= p.cost && !p.upgrade) {
      completeNewLine(next, network, p, constructionRng(next, p, 0x4f50454e), news, true);
      completed.add(p.railroad);
    } else keep.push(p);
  }
  next.projects = keep;
  // Clear construction credit at actual completion just as the monthly
  // builder does. Other projects keep the balance alive.
  for (const id of completed) if (!keep.some(p => p.railroad === id)) next.companies[id]!.constructionBonds = 0;
  worksMonth(next, news, billing);
  workOnCrossings(next, news, billing);
  regaugeMonth(next, news, billing);
  // The day's effect on each road's till and debts, whichever job it was for.
  const paper = { ...old?.paper };
  for (const [id, c] of Object.entries(next.companies)) {
    const was = state.companies[id]!;
    const change = c.treasury - was.treasury;
    const delta = Math.round(change);
    if (!Number.isFinite(change) || Math.abs(change - delta) > 1e-4 || !Number.isSafeInteger((ledger.roads[id] ?? 0) + delta)) throw new Error('Invalid daily construction cash.');
    if (delta) ledger.roads[id] = (ledger.roads[id] ?? 0) + delta;
    if (c.bonds !== was.bonds) {
      const p = postedPaper(state, id);
      paper[id] = { bonds: p.bonds + c.bonds - was.bonds, interest: p.interest + c.bondInterest - was.bondInterest };
    }
  }
  if (Object.keys(paper).length) ledger.paper = paper;
  // Your own construction company's margin comes to you as the work is paid for.
  noteCash(next, 'Building and charters', next.cash - state.cash);
  return { state: next, news };
}

/** A month of chartering and construction. */
export function buildLines(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const billing = billingOf(state);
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
    carryOnWork(p, c, rr.short, name(p.from), name(p.to), news);
    if (p.stage === 'charter') {
      p.monthsLeft -= 1;
      if (p.monthsLeft > 0) {
        keep.push(p);
      } else {
        const where = p.states?.length ? p.states.join(' and ') : 'the state';
        const mine = (p.owner ?? PLAYER) === PLAYER;
        const outcome = voteCharter(state, p, rng);
        noteCharterVote(state, p, outcome, `the ${rr.short} charter`);
        if (outcome === 'granted' || outcome === 'conditions') {
          grantCharters(state, p);
          p.stage = 'building';
          const uk = isBritain(state.scenarioId);
        news.push({ ...(mine ? { pop: 'charter' as const } : {}), kind: 'building', text: isGermany(state.scenarioId)
          ? (outcome === 'granted'
            ? `The ${rr.name} has its concession from ${sovereigns(p.states)} for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let, and work waits on your word.' : ' The surveyors and the gangs go out.'}`
            : `The ${rr.short} gets its concession from ${name(p.from)} to ${name(p.to)}, with conditions. The mails must ride free, the generals want towers on the bridges, and every train must stop at the capital. The line will cost ${coin(p.cost)}.`)
          : uk
          ? (outcome === 'granted'
            ? `The ${rr.name} Act passes, for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let, and work waits on your word.' : ' The surveyors and the navvies go out.'}`
            : `The ${rr.short} bill for the line from ${name(p.from)} to ${name(p.to)} passes, but the committee has written in a station at every market town and a cheap train more each day. The line will cost ${coin(p.cost)}.`)
          : isJapan(state.scenarioId)
          ? (outcome === 'granted'
            ? `The ${rr.name} has its charter for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let, and work waits on your word.' : ' The survey flags go out across the paddies.'}`
            : `The ${rr.short} has its charter from ${name(p.from)} to ${name(p.to)}, with conditions. The mails ride free, every temple wood must be gone around, and there must be a station wherever the governor has a friend. The line will cost ${coin(p.cost)}.`)
          : outcome === 'granted'
            ? `${where} grants the ${rr.name} a charter for its line from ${name(p.from)} to ${name(p.to)}.${p.held ? ' The contracts are not yet let, and work waits on your word.' : ' Survey crews and graders go out.'}`
            : `${where} passes the ${rr.short} charter from ${name(p.from)} to ${name(p.to)}, but with conditions, a depot in every county seat and a tax on gross earnings. The line will cost ${coin(p.cost)}.` });
          keep.push(p);
        } else if (outcome === 'delayed') {
          news.push({ kind: 'politics', text: `${isGermany(state.scenarioId) ? `The ministry sends the ${rr.short} concession back for another opinion.` : `The committee holds the ${rr.short} ${isBritain(state.scenarioId) ? 'bill' : 'charter'} over for hearings.`} ${mine ? 'There are two more months to work the officials.' : 'It will be decided in two months.'}` });
          keep.push(p);
        } else {
          news.push({ ...(mine ? { pop: 'charterLost' as const } : {}), kind: 'building', text: isGermany(state.scenarioId) ? `${p.states?.some((st) => jealous(state, st)) ? `${sovereigns(p.states).replace(/^the/, 'The')} will have no private railroad beside the state's own, and refuses` : `${sovereigns(p.states).replace(/^the/, 'The')} refuses`} the ${rr.short} its concession from ${name(p.from)} to ${name(p.to)}.` : besideState(state, p) ? `The state has its own trains between ${name(p.from)} and ${name(p.to)}, and will not have anyone else's. ${where} turns down the ${rr.short} charter.` : isJapan(state.scenarioId) ? `${where} turns down the ${rr.short} charter from ${name(p.from)} to ${name(p.to)}. The Home Minister had been spoken to.` : isBritain(state.scenarioId) ? `The committee throws out the ${rr.short} bill for a line from ${name(p.from)} to ${name(p.to)}. The rival interests had the votes.` : `${where} turns down the ${rr.short} charter from ${name(p.from)} to ${name(p.to)}. The rival interests had the votes.` });
        }
      }
      continue;
    }
    // A charter on paper: nothing is spent until the company lets the contracts.
    if (p.held) {
      keep.push(p);
      continue;
    }
    const mine = (p.owner ?? PLAYER) === PLAYER;
    if (billing === 'close') {
      // The days have paid for the work, and new track opened on its day. A job let at this close starts tomorrow.
      if (!p.upgrade || p.spent < p.cost) {
        keep.push(p);
        continue;
      }
    } else {
      reviewConstructionExtras(state, network, p, rng, news);
      if (!payTrack(state, p, c, billDue(p, monthlyBill(p), billing).spend, rr.short, name(p.from), name(p.to), news, false)) {
        keep.push(p);
        continue;
      }
    }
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
      completeNewLine(state, network, p, rng, news);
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
export function checkSolvency(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { scenario } = worldOf(state);
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id];
    // A state makes good what its own road loses (crown.ts).
    if (!c || c.crown) continue;
    if (c.receivership > 0) {
      // From 1892 the South's bankrupt roads wait for Morgan's plan (morgan.ts).
      if (awaitsMorgan(state, rr.id)) {
        c.receivership = Math.max(2, c.receivership - 1);
        continue;
      }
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
        const stake = (state.holdings[rr.id] ?? 0) > 0 || (state.bondsHeld?.[rr.id]?.face ?? 0) > 0;
        news.push({ ...(stake ? { pop: 'auction' as const } : {}), kind: 'finance', railroad: rr.id, text: `The ${rr.name} is sold under foreclosure at the courthouse door. It could not earn its interest, so the bondholders write off ${coin(cut)} of their claim and take ${issued.toLocaleString('en-US')} new shares for it. The old stock is watered by a third, the fixed charges are lighter, and an independent board named by the court takes the chair.${yours}` });
      } else {
        news.push({ kind: 'finance', railroad: rr.id, text: `The ${rr.name} comes out of receivership. ${debt > 0 ? `Its floating debt of ${coin(debt)} is funded in new bonds at ${Math.round(REORGANISATION_RATE * 100)}%, and ` : ''}an independent board named by the court takes the chair.${yours}` });
      }
      resumeWorks(state, rr.id, news);
      continue;
    }
    if (floatingDebt(c) <= receivershipLimit(c)) {
      // The Street hears of a road in trouble before the court does.
      const share = floatingDebt(c) / receivershipLimit(c);
      if (share > DISTRESS && !c.distress) {
        c.distress = true;
        news.push({ kind: 'finance', railroad: rr.id, text: `The ${rr.name} is said to be borrowing at two percent a month to meet its coupons. Its floating debt stands at ${coin(floatingDebt(c))}, and the Street is asking how long it can go on.` });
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
  if (isSouth(state.scenarioId) && !state.fellRoads?.includes(id)) (state.fellRoads ??= []).push(id);
  c.controller = BOARD;
  c.payout = 0;
  c.maintenance = 'normal';
  c.challenge = false;
  c.canvassed = false;
  delete c.milking;
  c.price = Math.max(2, Math.round(c.price * 0.4 * 8) / 8);
  // Whatever is building stays as it stands, the grading open and the contracts unpaid, until the court decides the road's fate.
  const standing = frozenWorks(state, id);
  news.push({ ...(wasMine ? { pop: 'receiver' as const } : {}), kind: 'finance', text: `The ${rr.name} cannot meet its ${floatingDebt(c) > 0 ? `floating debt of ${coin(floatingDebt(c))}` : 'coupons'}. Its creditors go to court and a receiver takes over the line${wasMine ? ' from you' : ''}. The shares collapse.${standing ? ` Work stops where it stands on ${standing === 1 ? 'the one job' : `the ${standing} jobs`} under way, until the road is reorganized.` : ''}` });
}

/** The governments a German concession comes from, in a sentence. */
const sovereigns = (states: string[] | undefined) => (states?.length ? `the government${states.length > 1 ? 's' : ''} of ${states.length > 2 ? `${states.slice(0, -1).join(', ')} and ${states.at(-1)}` : states.join(' and ')}` : 'the ministry').replace('of Thuringian', 'of the Thuringian');

export function seasonNews(month: number, state?: WinterGame): RailNews[] {
  if (isJapan(eraOf()) && month !== 9) {
    if (month === 1) return [{ kind: 'season', text: 'Snow lies to the eaves all down the coast of the Japan Sea, and the junks are drawn up until April. On the other side of the mountains the sun shines.' }];
    if (month === 6) return [{ kind: 'season', text: 'The rains have come. The rice is set out in the paddies, and every railroad has men out at night looking at its embankments.' }];
    return [];
  }
  // British canals and coasters run all year: only the harvest marks the seasons.
  if (isBritain(eraOf()) && month !== 9) return [];
  // The South's rivers do not freeze, and its harvest is the cotton (cotton.ts).
  if (isSouth(eraOf())) return [];
  const world = WORLD_SEASONS[eraOf()];
  if (world) {
    const text = (state && iceNews({ ...state, month })) ?? world.news[month];
    return text ? [{ kind: 'season', text }] : [];
  }
  // Where the winters vary, the ice comes and goes on its own dates.
  if (state && variableWinters(state) && month !== 9) {
    const text = iceNews({ ...state, month });
    return text ? [{ kind: 'season', text }] : [];
  }
  if (month === 4) return [{ kind: 'season', text: 'Navigation opens on the lakes, the Erie Canal and the Hudson. Grain turns to the boats, and the railroads lose much of their through freight until winter.' }];
  if (month === 12) return [{ kind: 'season', text: 'Ice closes the canal and the Hudson. Through freight returns to the railroads for the winter.' }];
  if (month === 9) return [{ kind: 'season', text: 'The harvest is coming in. Grain shipments will build through the autumn.' }];
  return [];
}

export function advance(state: RailGameState): void {
  delete state.operatingAccrual;
  delete state.constructionAccrual;
  delete state.strategicLedger;
  state.clock = { ...newClock(), sequence: state.clock.sequence, ...(state.clock.events ? { events: 'dated' as const } : {}) };
  state.month += 1;
  if (state.month > 12) {
    state.month = 1;
    state.year += 1;
  }
}

export function roadShort(state: RailGameState, id: string): string {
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
function companiesAtWork(n: number, region = 'New York to Chicago'): string {
  const where = region === 'New York to Chicago' ? 'between New York and Chicago' : `in ${region.replace(/^The /, 'the ')}`;
  return n === 0 ? `No railroad yet runs ${where}, and the map is open.` : n === 1 ? `One company works the lines ${where}.` : `${n} companies work the lines ${where}.`;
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

type SandboxWorld = Pick<Sandbox, 'shift' | 'closed' | 'absent' | 'volatility' | 'growth' | 'madeRoads' | 'newBarons' | 'arrivals'>;

/** The roads and barons a sandbox leaves out or makes up, how far it moves the calendar, and when its rivals arrive. */
function sandboxWorld(scenario: RailScenario, opts: NewGameOptions | undefined, seed: number): SandboxWorld {
  const sb = opts?.sandbox;
  if (!sb) return {};
  const out: SandboxWorld = {};
  if (sb.growth === 'random') out.growth = 'random';
  if (sb.calendar !== undefined) {
    const shift = Math.min(CALENDAR_LAST, Math.max(calendarFirst(scenario.id), Math.floor(sb.calendar))) - scenario.startYear;
    if (shift) out.shift = shift;
  }
  const opening = scenario.startYear + (out.shift ?? 0);
  // Heirs come and go with the men they follow.
  const chiefs = scenario.barons.filter((b) => !b.heirOf && !b.firm && b.id !== opts?.baron);
  const scheduled = sb.starts === 'random' || sb.starters !== undefined || sb.interval !== undefined;
  // With arrivals of your own, the men at work from the first come before those history brought later.
  const order = scheduled ? [...chiefs.filter((b) => !b.arrives), ...chiefs.filter((b) => b.arrives)] : chiefs;
  let rivals = order;
  if (sb.rivals !== undefined) {
    const n = Math.min(MAX_RIVALS, Math.max(0, Math.floor(sb.rivals)));
    rivals = order.slice(0, n);
    const gone = new Set(order.slice(n).map((b) => b.id));
    for (const b of scenario.barons) if (b.heirOf && gone.has(b.heirOf)) gone.add(b.id);
    if (gone.size) out.absent = [...gone];
    if (n > order.length) {
      out.newBarons = madeBarons(scenario, n - order.length, seed, opening);
      rivals = [...rivals, ...out.newBarons];
    }
  }
  const random = sb.roadKind === 'random';
  if (random || sb.roadIds || (sb.roads !== undefined && sb.roads < scenario.railroads.length)) {
    // The roads of the baron you play are always there; past them, the roads drawn, down to none at all.
    const keep = new Set(random ? [] : sb.roadIds ?? drawRoads(scenario, Math.floor(sb.roads ?? 0), seed));
    for (const r of scenario.railroads) if (opts?.baron && r.baron === opts.baron) keep.add(r.id);
    const closed = scenario.railroads.filter((r) => !keep.has(r.id)).map((r) => r.id);
    if (closed.length) out.closed = closed;
  }
  if (random) {
    const n = Math.min(MAX_ROADS, Math.max(0, Math.floor(sb.roads ?? 0)));
    const made = (sb.madeRoads ?? madeRoads(scenario, n, seed)).slice(0, n).map(({ baron: _, ...r }) => ({ ...r }));
    if (made.length) out.madeRoads = made;
  }
  if (scheduled) {
    let list = rivals;
    let starters = sb.starters ?? list.filter((b) => !b.arrives).length;
    let interval = sb.interval ?? 2;
    if (sb.starts === 'random') {
      list = shuffled(list, seed);
      starters = Math.floor(sandboxLuck(seed, 'starters') * (list.length + 1));
      interval = INTERVAL_MIN + Math.floor(sandboxLuck(seed, 'interval') * (INTERVAL_MAX - INTERVAL_MIN + 1));
    }
    interval = Math.min(INTERVAL_MAX, Math.max(INTERVAL_MIN, Math.floor(interval)));
    const open = new Set(scenario.railroads.filter((r) => !out.closed?.includes(r.id)).map((r) => r.baron));
    out.arrivals = arrivalPlan(list, starters, interval, opening, seed, (id) => open.has(id));
    // On a map of chance roads, each man at work from the first has one of them.
    if (out.madeRoads) {
      const first = list.slice(0, Math.max(0, starters));
      first.forEach((b, i) => {
        const r = out.madeRoads![i];
        if (r) Object.assign(r, { baron: b.id, control: b.name, insiders: Math.max(r.insiders ?? 0.1, 0.25) });
      });
    } else if (scenario.sandboxOnly) {
      // A map with no barons of its own gives each of them one of history's roads instead.
      // A man of the map's own history keeps his own roads, if they are open, and gets none.
      const free = shuffled(scenario.railroads.filter((r) => !out.closed?.includes(r.id) && !r.baron), seed);
      const bare = list.slice(0, Math.max(0, starters)).filter((b) => !open.has(b.id));
      const held = bare.flatMap((b, i) => (free[i] ? [{ ...free[i], baron: b.id, control: b.name, insiders: 0.25 }] : []));
      if (held.length) out.madeRoads = held;
    }
  }
  // Holding companies belong to history's own roads and calendar.
  if (Object.keys(out).length) {
    const firms = scenario.barons.filter((b) => b.firm).map((b) => b.id);
    if (firms.length) out.absent = [...(out.absent ?? []), ...firms];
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
    clock: newClock(),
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
    tariff: isGermany(scenario.id) || isJapan(scenario.id) ? 'reduced' : 'war',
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
  // The roads' old bonds pay what is usual in the country, to the quarter percent.
  const openingCoupon = Math.round(usualCoupon(interestLevel(state)) * 400) / 400;
  scenario.railroads.forEach((rr, i) => {
    const shares = Math.round(rr.stock / PAR);
    // A baron who has yet to arrive finds his road in its board's hands.
    const holder = rr.crown ? CROWN : rr.baron && scenario.barons.some((b) => b.id === rr.baron) && !rules.arrivals?.[rr.baron] ? rr.baron : BOARD;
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
      bondInterest: rr.bonds * openingCoupon,
      constructionBonds: 0,
      invested: 0,
      receivership: 0,
      ...(rr.crown ? { crown: rr.crown } : {}),
    };
  });
  // A moved calendar opens on a country as big as it was that year, at that year's prices: the roads' traffic, tariffs and debts with it.
  const nation = nationOf(scenarioId);
  const era = rules.shift ? eraScale(nation, base.startYear, scenario.startYear) : 1;
  const price = priceRatio(nation, base.startYear, scenario.startYear);
  // Railroad Fever and the Gateway keep their own prices on their own calendar (indiana.ts).
  if (!(isFever(scenarioId) && !rules.shift)) {
    state.priceDrift = price;
    state.priceOpen = price;
    state.costLevel = price;
  } else if (isGateway(scenarioId)) state.costLevel = openingPriceLevel(scenarioId, scenario.startYear) ?? 1;
  // Every place is the size it was in the opening year; the country's trade is then what is left of the era's growth.
  const sizes = rules.shift ? startingSizes(state, base.startYear, scenario.startYear, (y) => peopleIn(nation, y)) : undefined;
  const traffic = era / (sizes ? sizesTraffic(worldOf(state).flows, sizes) : 1);
  if (sizes) state.cityGrowth = { index: { ...sizes }, rate: {}, lines0: {} };
  if (traffic !== 1) state.eraScale = Math.round(traffic * 10000) / 10000;
  if (era !== 1 || price !== 1) {
    for (const c of Object.values(state.companies)) {
      c.bonds = Math.round(c.bonds * era * price);
      c.bondInterest *= era * price;
      c.treasury = Math.round(c.treasury * era * price);
      c.rateIndex *= price;
    }
  }
  // The war's wreck on the Southern roads, which their first year's record shows.
  seedRuin(state);
  // Boats the roads already run on the lakes.
  const boats = (FIRST_BOATS[scenarioId] ?? []).filter((b) => state.companies[b.railroad]);
  if (boats.length) state.facilities = [...(state.facilities ?? []), ...boats.map((b) => ({ ...b }))];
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
  seedGermany(state);
  seedInterest(state);
  seedJapan(state);
  state.year = scenario.startYear;
  // A scenario may open in spring: the South's begins as the armies go home in May 1865.
  state.month = base.startMonth ?? 1;
  state.rngState = rng.state;
  initGrowth(state, sizes);
  seedFirms(state);
  seedLines(state);
  const sb = opts?.sandbox;
  if (sb) {
    // Only a man of your own making can arrive late: a baron of history is at his desk from the first.
    const last = sb.endYear === null ? Infinity : sb.endYear ?? scenario.endYear;
    const startYear = opts?.baron ? scenario.startYear : Math.min(last - 1, Math.max(scenario.startYear, Math.floor(sb.startYear ?? scenario.startYear)));
    const endYear = sb.endYear === null ? null : Math.max(startYear + 1, Math.floor(sb.endYear ?? scenario.endYear));
    // The dated events of history belong to the scenario's own years.
    // History on the calendar's own dates, or the dice's.
    const historic = sb.history !== false && sb.history !== 'random';
    state.sandbox = { ...rules, startYear, history: historic, endYear, ...(historic ? {} : { chance: true as const }) };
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
  const scene = rules.shift || (rules.madeRoads && !base.sandboxOnly) ? 'The calendar and the roads are your own.' : base.opening ?? 'The war is ending and the railroads are worn out from carrying it.';
  const late = state.year > scenario.startYear;
  const opens = MONTH_NAMES[(late ? 1 : base.startMonth ?? 1) - 1];
  const opening = late ? `January ${state.year}. The barons have had ${state.year - scenario.startYear} years' start on you.` : `${opens} ${scenario.startYear}. ${scene}`;
  state.news = [{ kind: 'report', text: `${opens} ${scenario.startYear}. ${scene} ${companiesAtWork(Object.keys(state.companies).length, base.region)} You have ${coin(state.cash)} and no railroad.` }];
  applyPlayer(state, scenario.barons, opts ?? {}, Math.max(scenario.startYear, state.year));
  state.difficulty = opts?.difficulty ?? 'executive';
  if (opts?.oldAge) state.oldAge = true;
  if (sb?.cash !== undefined && sb.cash > 0) state.cash = Math.floor(sb.cash);
  // The level sets the purse a newcomer starts with, unless you named the sum yourself. A historic baron keeps the fortune history gave him.
  else if (!state.playingAs && difficultyOf(state).cash !== 1) state.cash = roundFortune(state.cash * difficultyOf(state).cash);
  const bg = backgroundOf(state);
  if (late && !bg) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length, base.region)} You have ${coin(state.cash)} and no railroad.` }];
  else if (sb?.cash && !bg && !state.playingAs) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length, base.region)} You have ${coin(state.cash)} and no railroad.` }];
  if (bg) state.news = [{ kind: 'report', text: `${opening} ${companiesAtWork(Object.keys(state.companies).length, base.region)} You are ${state.player!.name === 'You' ? '' : `${state.player!.name}, `}${/^[aeiou]/i.test(bg.label) ? 'an' : 'a'} ${isGermany(scenarioId) ? bg.label.replace(/[A-Z]/g, (c, i) => (/^(Rhineland|Berlin|Junker)/.test(bg.label) && i === 0 ? c : c.toLowerCase())) : bg.label.toLowerCase().replace(/^(nihonbashi|osaka)/, (w) => w[0]!.toUpperCase() + w.slice(1))}, with ${coin(state.cash)} in hand${bg.backed ? `, of which ${coin(bg.backed)} belongs to ${bg.backers}` : ''}, and no railroad.` }];
  if (state.playingAs) {
    const mine = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER).map(([id]) => scenario.railroads.find((r) => r.id === id)?.short ?? id);
    state.news = [{ kind: 'report', text: `${opens} ${scenario.startYear}. ${scene} You are ${state.player!.name}, with ${coin(state.cash)} in ready money${mine.length ? ` and the ${mine.join(' and the ')} in your hands` : ''}. History need not go the way it did.` }];
  }
  state.news = datedNews(state.news, dateAt(state), dateAt(state), 'start');
  state.worthHistory = [railNetWorth(state)];
  // The years played before you came are no part of your own books.
  delete state.worthBook;
  delete state.cashBook;
  delete state.yearbook;
  delete state.worldBook;
  keepWorthSnap(state, roadNames(state));
  keepWorld(state, state.year * 12 + state.month - 2);
  return state;
}

/** How deep in railStep we are: moves made on your behalf inside another are booked by the outer one. */
let stepDepth = 0;

/** Why the last move was turned away by the books rather than by the rules of the game, for the desk to tell the player. */
let refusal: string | undefined;
/** Take the reason the last move was turned away, if the books turned it away. */
export function takeRefusal(): string | undefined {
  const why = refusal;
  refusal = undefined;
  return why;
}
/** Whether a move leaves the books wrong where they were right before it. A fault already there is no reason to refuse every move after it. */
function spoilsBooks(state: RailGameState, next: RailGameState): boolean {
  const id = financialProblem(next);
  if (id === null || financialProblem(state) !== null) return false;
  refusal = `That was not done, because it would have left ${id ? `the ${roadShort(next, id)}'s books` : 'your accounts'} wrong. Nothing was changed.`;
  return true;
}

/**
 * The clock's own events: the month's close, the week's exchange, the dated events and the broker's review.
 * The books never turn these away, since the day cannot open without them and a refused one would stop the clock for good.
 */
function scheduled(action: RailAction): boolean {
  return action.type === 'endTurn' || action.type === 'exchangeWeek' || action.type === 'datedEvents' || action.type === 'strategicReview';
}

/** Railroads by their short names, for the books. */
export function roadNames(state: RailGameState): (id: string) => string {
  const { network } = worldOf(state);
  return (id) => network.railroads.get(id)?.short ?? id;
}

export function railStep(state: RailGameState, action: RailAction): RailGameState {
  if (!validAction(action)) {
    refusal = 'That was not done, because a number in it could not be read. Check the amounts and try again.';
    return state;
  }
  // Keeping a page of the Office is no move, and can be done when the game is over.
  if (action.type === 'plate') return plateStep(state, action);
  // Nor is clearing a matter of your manager's off the Desk.
  if (action.type === 'dropMatter') return dropMatter(state, action);
  stepDepth++;
  try {
    const next = stepOnce(state, action);
    if (next !== state && !scheduled(action) && stepDepth === 1 && spoilsBooks(state, next)) return state;
    // Whatever moved, a sell order is never left for more than you hold.
    if (next !== state && next.orders?.some((o) => o.side !== 'buy')) trimSellOrders(next, next.news);
    // Overdrawn after a sale, with nothing left and no banker: the end.
    if (next !== state && action.type !== 'endTurn') checkRuin(next, next.news);
    if (next !== state && !scheduled(action) && stepDepth === 1 && spoilsBooks(state, next)) return state;
    // The month's end books itself as it goes; your own moves are booked here.
    if (next !== state && action.type !== 'endTurn' && stepDepth === 1) {
      // A dividend your own motion declared is a dividend, whatever else the move came to.
      const paid = roadsPaid(next, state) - roadsPaid(state, state);
      noteCash(next, DIVIDENDS, paid, state);
      noteCash(next, actionCashLabel(action, roadNames(next)), next.cash - state.cash - paid, state);
    }
    if (next !== state && stepDepth === 1) {
      const clock = { ...next.clock, sequence: state.clock.sequence + 1 };
      // The low-level weekly and monthly actions remain usable by legacy tests
      // and prehistory. Only the scheduler exposes normal live day advancement.
      if (action.type === 'exchangeWeek') clock.day = Math.max(clock.day, exchangeDay(action.week));
      if (action.type === 'endTurn' && next.finished) {
        clock.day = daysIn(next.year, next.month);
        clock.phase = 'monthClosed';
      }
      next.clock = clock;
      if (action.type === 'endTurn' && state.clock.events) {
        const arrival = dateAt(next);
        const extra = next.news.filter(n => !n.id);
        if (extra.length) next.news = [...next.news.filter(n => n.id), ...datedNews(extra, lastDate(state), arrival, 'close-extra')];
      }
      if (action.type === 'endTurn' && next.monthClose) freezeReports(next);
    }
    return next;
  } finally {
    stepDepth--;
  }
}
/** Each kind of action's handler, tried in turn: the first not to return null decides. */
const ACTION_STEPS = [marketStep, personalStep, boardStep, roadsStep, buildingStep, politicsStep, corporateStep, industryStep, agentsStep];


function stepOnce(state: RailGameState, action: RailAction): RailGameState {
  if (state.finished && action.type !== 'playOn') return state;
  for (const step of ACTION_STEPS) {
    const out = step(state, action);
    if (out) return out;
  }
  switch (action.type) {
    case 'playOn': {
      if (!state.finished || state.shot || state.died || state.fled || state.ruined) return state;
      const next = structuredClone(state);
      next.finished = false;
      next.continued = true;
      // A terminal close's final notices were still on the desk. Preserve
      // them before play-on replaces the live paper with the new opening.
      const archived = next.archive.find(a => a.year === next.year && a.month === next.month);
      if (archived && next.news.length) {
        logRoads(next, next.year, next.month, next.news);
        archived.items = [...archived.items, ...next.news];
      }
      advance(next);
      next.news = [{ kind: 'report', text: `You are not done yet. The ${next.year} season opens with you still at your desk.` }, ...seasonNews(next.month, next)];
      return next;
    }
    case 'endTurn':
      return endTurn(state);
  }
  return state;
}

/** What buying shares would cost you, the edge your trait gives included. */
export function sharesCost(state: RailGameState, railroad: string, n: number): number {
  return buyCost(state.companies[railroad]!, n) * (1 - tradeEdge(state));
}

/** Buy shares for cash. Mutates the state; false, and nothing done, if you have not the cash or the shares are not to be had. */
export function buyShares(state: RailGameState, railroad: string, n: number): boolean {
  const c = state.companies[railroad];
  if (!c || !Number.isSafeInteger(n) || n <= 0 || n > publicShares(state, railroad)) return false;
  const cost = sharesCost(state, railroad, n);
  if (!Number.isFinite(cost) || cost <= 0 || cost > state.cash) return false;
  state.cash -= cost;
  state.holdings[railroad] = (state.holdings[railroad] ?? 0) + n;
  recordDeal(state, { side: 'buy', id: railroad, qty: n, amount: cost });
  printTrade(c, n, 'buy');
  return true;
}

/** Sell shares you hold. Mutates the state; returns what they fetched. */
export function sellShares(state: RailGameState, railroad: string, n: number): number {
  const c = state.companies[railroad];
  if (!c || !Number.isSafeInteger(n) || n <= 0) return 0;
  const held = state.holdings[railroad] ?? 0;
  const k = Math.min(n, held);
  if (!Number.isSafeInteger(k) || k <= 0) return 0;
  const proceeds = sellProceeds(c, k) * (1 + tradeEdge(state));
  if (!Number.isFinite(proceeds) || proceeds <= 0) return 0;
  state.cash += repayFromSale(state, proceeds);
  recordDeal(state, { side: 'sell', id: railroad, qty: k, amount: proceeds });
  state.holdings[railroad] = held - k;
  if (state.holdings[railroad] === 0) delete state.holdings[railroad];
  printTrade(c, k, 'sell');
  return proceeds;
}

/** Whether the boats are running this month, for the dateline. */
export function navigationOpen(state: RailGameState): boolean {
  return openShare(state) >= 0.5;
}
