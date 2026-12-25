import { JAPANESE_BENEFITS, JAPANESE_GROUPS } from './japaneseWords';
import { PLAYER } from './control';
import { isBritain, inNation, nationOf, isGermany, isJapan } from './era';
import type { CompanyState, RailGameState } from './railGame';
import { TRACK_WEAR } from './operations';
import { roadWage } from './wageBook';

// The men who work the road. Each trade has its own pay, its own grievances
// and, as the century goes on, its own brotherhood. The road's payroll is
// split among them as the returns to the Interstate Commerce Commission split
// it in 1890: a quarter of all the men on the track gangs, one in eleven on
// the engines, a few hundred clerks in the general office.
//
// The payroll is not counted twice. It is the wage share of the month's
// running costs, which already move with the wage scale, plus half of what is
// spent holding the track, which is mostly the section gangs' pay. Each
// trade's share of it, at its own day rate, gives the number of men.
//
// On top of the general wage scale the superintendent sets, you set the
// differentials between the trades, the hours, the discipline, the benefits
// and how the road deals with the brotherhoods. Each moves the men's temper,
// what the road costs to run, how often it wrecks, and how often the men walk.

/** The five heads of operating expenses in the annual reports of the 1870s. The same as Department in costs.ts. */
export type Department = 'way' | 'motive' | 'cars' | 'transportation' | 'general';
/** The trades you set pay for together. */
export type CraftGroup = 'enginemen' | 'trainmen' | 'stations' | 'shops' | 'track' | 'office';

export interface Craft {
  id: string;
  label: string;
  /** What the trade was called on an English line in the 1840s, when it differs. */
  british?: string;
  department: Department;
  group: CraftGroup;
  /** Share of all the road's men in this trade, before it is normalised. */
  share: number;
  /** A day's pay in dollars at the prices of 1865. */
  pay: number;
  /** What the trade was called on a German line, when the American word will not do. */
  german?: string;
  /** And on a Japanese one, when the German words will not do either. */
  japanese?: string;
  /** A day's pay in pounds on an English line in 1844. */
  payGB: number;
  /** The first year the trade exists on a railroad. */
  from?: number;
}

/** After the ICC's statistics of railways for 1890, rounded; the day rates are that year's averages. */
export const CRAFTS: Craft[] = [
  { id: 'engineers', label: 'Engineers', british: 'Engine drivers', german: 'Engine drivers', japanese: 'Engine drivers', department: 'motive', group: 'enginemen', share: 0.045, pay: 3.4, payGB: 0.3 },
  { id: 'firemen', label: 'Firemen', british: 'Firemen', department: 'motive', group: 'enginemen', share: 0.047, pay: 1.95, payGB: 0.17 },
  { id: 'conductors', label: 'Conductors', british: 'Guards', department: 'transportation', group: 'trainmen', share: 0.032, pay: 2.85, payGB: 0.17 },
  { id: 'brakemen', label: 'Brakemen and baggagemen', british: 'Brakesmen', german: 'Brakemen', department: 'transportation', group: 'trainmen', share: 0.085, pay: 1.75, payGB: 0.13 },
  { id: 'switchmen', label: 'Switchmen, flagmen and watchmen', british: 'Pointsmen and railway police', german: 'Line watchmen and pointsmen', department: 'transportation', group: 'trainmen', share: 0.065, pay: 1.6, payGB: 0.13 },
  { id: 'agents', label: 'Station agents', british: 'Station masters', german: 'Station inspectors', japanese: 'Station masters', department: 'transportation', group: 'stations', share: 0.04, pay: 1.75, payGB: 0.2 },
  { id: 'telegraphers', label: 'Telegraph operators', british: 'Telegraph clerks', department: 'transportation', group: 'stations', share: 0.03, pay: 1.85, payGB: 0.15, from: 1851 },
  { id: 'stationmen', label: 'Station hands and freight handlers', british: 'Porters', german: 'Porters and freight hands', department: 'transportation', group: 'stations', share: 0.11, pay: 1.5, payGB: 0.1 },
  { id: 'machinists', label: 'Machinists and boilermakers', british: 'Fitters and boilersmiths', german: 'Locksmiths and boilersmiths', japanese: 'Fitters and boilersmiths', department: 'motive', group: 'shops', share: 0.04, pay: 2.2, payGB: 0.25 },
  { id: 'roundhouse', label: 'Roundhouse men and shop helpers', british: 'Engine cleaners and shop laborers', department: 'motive', group: 'shops', share: 0.05, pay: 1.6, payGB: 0.12 },
  { id: 'carpenters', label: 'Car builders and carpenters', british: 'Carriage builders', department: 'cars', group: 'shops', share: 0.045, pay: 2.0, payGB: 0.22 },
  { id: 'carmen', label: 'Car repairers and inspectors', british: 'Wagon examiners', department: 'cars', group: 'shops', share: 0.06, pay: 1.6, payGB: 0.12 },
  { id: 'bridgemen', label: 'Bridge and building carpenters', british: 'Works carpenters', department: 'way', group: 'track', share: 0.02, pay: 1.9, payGB: 0.2 },
  { id: 'foremen', label: 'Section foremen', british: 'Gangers', german: 'Line masters', japanese: 'Track foremen', department: 'way', group: 'track', share: 0.035, pay: 1.65, payGB: 0.18 },
  { id: 'trackmen', label: 'Track gangs', british: 'Platelayers', department: 'way', group: 'track', share: 0.25, pay: 1.15, payGB: 0.12 },
  { id: 'clerks', label: 'General office clerks', british: 'Clerks', department: 'general', group: 'office', share: 0.035, pay: 2.1, payGB: 0.2 },
];

export const GROUPS: CraftGroup[] = ['enginemen', 'trainmen', 'stations', 'shops', 'track', 'office'];
export const GROUP_LABEL: Record<CraftGroup, string> = {
  enginemen: 'Enginemen', trainmen: 'Trainmen', stations: 'Station men', shops: 'Shopmen', track: 'Track gangs', office: 'Clerks',
};
export const GROUP_LABEL_GB: Record<CraftGroup, string> = {
  enginemen: 'Enginemen', trainmen: 'Guards and pointsmen', stations: 'Station staff', shops: 'Shopmen', track: 'Platelayers', office: 'Clerks',
};
const GROUP_LABEL_DE: Record<CraftGroup, string> = {
  enginemen: 'Enginemen', trainmen: 'Guards and brakemen', stations: 'Station officials', shops: 'Workshop men', track: 'Line keepers', office: 'Clerks',
};
/** What the crafts are called in the country of the game. */
export const groupLabels = (scenarioId: string) => inNation(scenarioId, GROUP_LABEL, GROUP_LABEL_GB, GROUP_LABEL_DE, JAPANESE_GROUPS);

/**
 * Share of the whole cost of working a road, before track wear is booked to
 * upkeep, that is wages at the going rate: near the three-fifths of the
 * American returns of the 1880s. WAGE_SHARE in executives is this.
 */
export const LABOR_COST_SHARE = 0.58;
/** Share of track upkeep (upkeep less renewals of engines, cars and shops) that is the section gangs' and bridge men's pay. */
export const TRACK_LABOR_SHARE = 0.45;
/** Share of the running costs, after track wear is booked to upkeep, that is the operating trades' pay at the going rate. */
export const OPERATING_LABOR_SHARE = (LABOR_COST_SHARE - TRACK_WEAR * TRACK_LABOR_SHARE) / (1 - TRACK_WEAR);
/** What the going wage along a road's line does to its running costs, and to the keep of its track. */
export const regionalPay = (wage: number): number => 1 + LABOR_COST_SHARE * (wage - 1);
export const regionalUpkeep = (wage: number): number => 1 + TRACK_LABOR_SHARE * (wage - 1);
/** Days a man works in a month. */
export const WORKDAYS = 26;

// Pay scales: you set each group's pay against the road's general scale.

/** The differentials you may set between the trades, against the general scale. */
export const DIFFERENTIALS = [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15];

/** The general wage scale against the going rate. */
function generalLevel(c: CompanyState): number {
  return c.wageLevel ?? (c.wages === 'cut' ? -0.2 : 0);
}

/** A group's pay against the going rate: the general scale and your differential. */
export function groupPay(c: CompanyState, g: CraftGroup): number {
  return generalLevel(c) + (c.payScale?.[g] ?? 0);
}

/** Weight of each group in the payroll at the going rate. */
const GROUP_WEIGHT: Record<CraftGroup, number> = (() => {
  const w = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<CraftGroup, number>;
  let total = 0;
  for (const k of CRAFTS) {
    w[k.group] += k.share * k.pay;
    total += k.share * k.pay;
  }
  for (const g of GROUPS) w[g] /= total;
  return w;
})();

/** The payroll-weighted extra from your differentials, against the general scale. */
export function differentialCost(c: CompanyState): number {
  if (!c.payScale) return 0;
  return GROUPS.reduce((s, g) => s + GROUP_WEIGHT[g] * (c.payScale?.[g] ?? 0), 0);
}

// Working conditions.

export type Hours = 0 | 1 | 2;
export const HOURS_LABEL: Record<Hours, string> = { 0: 'Until the work is done, fourteen hours and more', 1: 'A twelve-hour day', 2: 'A ten-hour day' };
const HOURS = {
  0: { cost: 0.97, morale: -0.07, wreck: 1.3 },
  1: { cost: 1, morale: 0, wreck: 1 },
  2: { cost: 1.05, morale: 0.06, wreck: 0.88 },
} as const;

export type Discipline = 'fines' | 'suspension' | 'brown';
export const DISCIPLINE_LABEL: Record<Discipline, string> = {
  fines: 'Fines from the pay and dismissal on the spot',
  suspension: 'Suspension without pay',
  brown: 'Brown\'s system of demerits on the record, with no lost time',
};
/** George Brown of the Fall Brook road first kept his men's records instead of laying them off, in 1885. */
export const BROWN_FROM = 1885;
const DISCIPLINE = {
  fines: { cost: 0.995, morale: -0.05, wreck: 1.05, turnover: 0.05 },
  suspension: { cost: 1, morale: 0, wreck: 1, turnover: 0 },
  brown: { cost: 1, morale: 0.04, wreck: 0.95, turnover: -0.04 },
} as const;

// Benefits.

export type BenefitId = 'passes' | 'hospital' | 'relief' | 'ymca' | 'pension';
export interface Benefit {
  id: BenefitId;
  label: string;
  /** A short note on what it is and what it does. */
  text: string;
  /** The first year a road could offer it. */
  from: number;
  /** What it costs, as a share of the payroll. */
  cost: number;
  morale: number;
  /** Against the usual chance of a damage claim from the men. */
  claims?: number;
  wreck?: number;
  /** Against the yearly share of men who leave. */
  turnover?: number;
}

export const BENEFITS: Benefit[] = [
  { id: 'passes', label: 'Free passes for the men and their families', text: 'Costs little but empty seats, and the men feel it.', from: 1830, cost: 0.003, morale: 0.02 },
  { id: 'hospital', label: 'Company surgeons and a hospital', text: 'Surgeons on retainer along the line and a road hospital, paid for by a stoppage from the pay and the company. Fewer men die of their injuries, and fewer sue.', from: 1850, cost: 0.008, morale: 0.03, claims: 0.85 },
  { id: 'relief', label: 'A relief association', text: 'Sick pay, accident pay and a death benefit, the men paying in and the company guaranteeing the fund, as on the Baltimore and Ohio from 1880. A man who takes its benefit signs away his right to sue.', from: 1880, cost: 0.012, morale: 0.04, claims: 0.65, turnover: -0.03 },
  { id: 'ymca', label: 'Railroad YMCA reading rooms', text: 'Beds, baths and books at the division points instead of the saloon, as the Vanderbilts paid for from 1872. Sober men wreck fewer trains.', from: 1872, cost: 0.003, morale: 0.015, wreck: 0.94 },
  { id: 'pension', label: 'Pensions for old servants', text: 'A pension at sixty-five for men with long service, paid by the company, as on the B&O from 1884 and the Pennsylvania from 1900. Men stay for it.', from: 1884, cost: 0.02, morale: 0.05, turnover: -0.06 },
];

/** British lines of the 1840s had their own versions. */
const BENEFIT_LABEL_GB: Partial<Record<BenefitId, string>> = {
  passes: 'Free passes for the servants and their families', hospital: 'A company surgeon and sick club', relief: 'A friendly society', ymca: 'Mechanics\' institutes and reading rooms', pension: 'Superannuation for old servants',
};
/** German companies ran sick and pension funds from their first years, and the law of 1838 made them liable for their injured. */
const BENEFIT_LABEL_DE: Partial<Record<BenefitId, string>> = {
  hospital: 'A company doctor and a sick fund', relief: 'A relief fund for widows and orphans', ymca: 'Workers\' reading rooms and canteens', pension: 'A pension fund for the officials',
};
const BENEFIT_TEXT_DE: Partial<Record<BenefitId, string>> = {
  hospital: 'Doctors on retainer along the line, paid for by a stoppage from the pay and the company. Fewer men die of their injuries, and fewer sue.',
  relief: 'Sick pay, accident pay and a death benefit, the men paying in and the company guaranteeing the fund. A man who takes its benefit is slower to sue.',
  ymca: 'Beds, coffee and books at the junctions instead of the tavern. Sober men wreck fewer trains.',
  pension: 'A pension at sixty-five for men with long service, as the state\'s own officials have. Men stay for it.',
};
const BENEFIT_FROM_DE: Partial<Record<BenefitId, number>> = { hospital: 1838, relief: 1842, ymca: 1855, pension: 1845 };
/** English lines got there first with some of them. */
const BENEFIT_FROM_GB: Partial<Record<BenefitId, number>> = { hospital: 1838, relief: 1840, ymca: 1840, pension: 1850 };

export function benefitLabel(b: Benefit, scenarioId: string): string {
  return inNation(scenarioId, {}, BENEFIT_LABEL_GB, BENEFIT_LABEL_DE, JAPANESE_BENEFITS.label)[b.id] ?? b.label;
}

/** What a benefit is and does, in the words of the country. */
export function benefitText(b: Benefit, scenarioId: string): string {
  const own: Partial<Record<BenefitId, string>> = isGermany(scenarioId) ? BENEFIT_TEXT_DE : isJapan(scenarioId) ? JAPANESE_BENEFITS.text : {};
  return own[b.id] ?? b.text;
}

/** The first year this road may offer a benefit. */
export function benefitFrom(b: Benefit, scenarioId: string): number {
  return inNation(scenarioId, {}, BENEFIT_FROM_GB, BENEFIT_FROM_DE, JAPANESE_BENEFITS.from)[b.id] ?? b.from;
}

export function benefitAvailable(state: Pick<RailGameState, 'year' | 'scenarioId'>, id: BenefitId): boolean {
  const b = BENEFITS.find((x) => x.id === id);
  return !!b && state.year >= benefitFrom(b, state.scenarioId);
}

const GERMAN_UNIONS_FROM = 1897;
/** The engine drivers of the Nippon Railway struck in February 1898 and founded a union on it. */
const JAPANESE_UNIONS_FROM = 1898;

const benefitsOf = (c: CompanyState) => BENEFITS.filter((b) => c.benefits?.includes(b.id));

// The brotherhoods.

export type UnionPolicy = 'blacklist' | 'tolerate' | 'recognize';
export const UNION_LABEL: Record<UnionPolicy, string> = {
  blacklist: 'The ironclad oath, spotters and the blacklist',
  tolerate: 'Leave the brotherhoods alone',
  recognize: 'Recognize the brotherhoods and sign schedules',
};

/** When each trade's brotherhood was founded in America, and the share of the group it came to hold. */
const BROTHERHOODS: { group: CraftGroup; from: number; name: string; share: number }[] = [
  { group: 'enginemen', from: 1863, name: 'the Brotherhood of Locomotive Engineers', share: 0.5 },
  { group: 'trainmen', from: 1868, name: 'the Order of Railway Conductors', share: 0.15 },
  { group: 'enginemen', from: 1873, name: 'the Brotherhood of Locomotive Firemen', share: 0.4 },
  { group: 'trainmen', from: 1883, name: 'the Brotherhood of Railroad Trainmen', share: 0.45 },
  { group: 'shops', from: 1885, name: 'the Knights of Labor', share: 0.4 },
  { group: 'trainmen', from: 1886, name: 'the Switchmen\'s Mutual Aid Association', share: 0.15 },
  { group: 'track', from: 1893, name: 'the American Railway Union', share: 0.3 },
  { group: 'stations', from: 1893, name: 'the American Railway Union', share: 0.3 },
  { group: 'stations', from: 1886, name: 'the Order of Railroad Telegraphers', share: 0.15 },
];
/** In Britain the Amalgamated Society of Railway Servants took in every grade from 1871. */
const ASRS_FROM = 1871;

/** How much of a group is organised, 0 to 1, by the year. */
export function organized(state: Pick<RailGameState, 'year' | 'scenarioId'>, g: CraftGroup): number {
  if (isJapan(state.scenarioId)) return state.year >= JAPANESE_UNIONS_FROM && g === 'enginemen' ? 0.2 : 0;
  if (isGermany(state.scenarioId)) return state.year >= GERMAN_UNIONS_FROM && g !== 'office' ? 0.1 : 0;
  if (isBritain(state.scenarioId)) return state.year >= ASRS_FROM && g !== 'office' ? 0.4 : 0;
  // A brotherhood takes some years to sign up its men.
  return Math.min(1, BROTHERHOODS.filter((b) => b.group === g).reduce((s, b) => s + b.share * Math.min(1, Math.max(0, (state.year - b.from) / 8)), 0));
}

/** The brotherhoods that exist by this year, by name. */
export function brotherhoods(state: Pick<RailGameState, 'year' | 'scenarioId'>): string[] {
  if (isJapan(state.scenarioId)) return state.year >= JAPANESE_UNIONS_FROM ? ['the Reform Society of Engine Drivers'] : [];
  if (isGermany(state.scenarioId)) return state.year >= GERMAN_UNIONS_FROM ? ['the Union of German Railroad Men'] : [];
  if (isBritain(state.scenarioId)) return state.year >= ASRS_FROM ? ['the Amalgamated Society of Railway Servants'] : [];
  return [...new Set(BROTHERHOODS.filter((b) => state.year >= b.from).map((b) => b.name))];
}

/** The share of the road's men who belong to a brotherhood, by headcount. */
export function organizedShare(state: Pick<RailGameState, 'year' | 'scenarioId'>): number {
  let s = 0;
  let total = 0;
  for (const k of CRAFTS) {
    s += k.share * organized(state, k.group);
    total += k.share;
  }
  return s / total;
}

/** Whether there is anyone to recognise. */
export function canRecognize(state: Pick<RailGameState, 'year' | 'scenarioId'>): boolean {
  return brotherhoods(state).length > 0;
}

/** Spotters and Pinkertons cost this share of the payroll. */
const BLACKLIST_COST = 0.006;

// The effects.

export interface LaborYear {
  year: number;
  scenarioId: string;
}

/** What your labor policies add to the men's temper, against the old even level. */
export function laborMorale(c: CompanyState, s: LaborYear): number {
  const hours = HOURS[(c.hours ?? 1) as Hours] ?? HOURS[1];
  const disc = DISCIPLINE[c.discipline ?? 'suspension'];
  const benefits = benefitsOf(c).reduce((sum, b) => sum + b.morale, 0);
  const union = c.unions ?? 'tolerate';
  const org = organizedShare(s);
  const unionMorale = union === 'blacklist' ? -0.02 - 0.1 * org : union === 'recognize' ? 0.08 * org : 0;
  // Most of the men feel the differentials by how much of the payroll they move.
  return hours.morale + disc.morale + benefits + unionMorale + differentialCost(c) * 1.5;
}

/** Running costs from hours, discipline and your differentials. Benefits are paid apart, in laborMonth. */
export function laborCostFactor(c: CompanyState): number {
  const hours = HOURS[(c.hours ?? 1) as Hours] ?? HOURS[1];
  return hours.cost * DISCIPLINE[c.discipline ?? 'suspension'].cost * (1 + LABOR_COST_SHARE * differentialCost(c)) * turnoverCost(c);
}

/** The share of the men who leave in a year: the content stay, the bitter drift off, and green hands are slower and wreck more. */
export function turnover(c: CompanyState): number {
  const morale = c.morale ?? 0.6;
  const disc = DISCIPLINE[c.discipline ?? 'suspension'].turnover;
  const ben = benefitsOf(c).reduce((s, b) => s + (b.turnover ?? 0), 0);
  return Math.round(Math.max(0.06, Math.min(0.9, 0.22 + (0.6 - morale) * 0.7 + disc + ben)) * 100) / 100;
}

/** The usual turnover on an American road of the 1880s. */
export const USUAL_TURNOVER = 0.22;

function turnoverCost(c: CompanyState): number {
  return 1 + (turnover(c) - USUAL_TURNOVER) * 0.05;
}

/** Wrecks against the usual, from hours, discipline, sober men and green hands. */
export function laborWreckFactor(c: CompanyState): number {
  if (c.controller !== PLAYER) return 1;
  const hours = HOURS[(c.hours ?? 1) as Hours] ?? HOURS[1];
  const ben = benefitsOf(c).reduce((s, b) => s * (b.wreck ?? 1), 1);
  return hours.wreck * DISCIPLINE[c.discipline ?? 'suspension'].wreck * ben * (1 + (turnover(c) - USUAL_TURNOVER) * 0.4);
}

/** The men's damage claims against the usual, from the surgeons and the relief association. */
export function laborClaimFactor(c: CompanyState): number {
  if (c.controller !== PLAYER) return 1;
  return benefitsOf(c).reduce((s, b) => s * (b.claims ?? 1), 1);
}

/**
 * The chance of a strike against the usual. Spotters and the blacklist keep
 * the men quiet until they cannot be kept; recognised brotherhoods settle
 * grievances at the table, unless the road breaks the schedule it signed.
 */
export function unionStrikeFactor(c: CompanyState, s: LaborYear): number {
  const org = organizedShare(s);
  const union = c.unions ?? 'tolerate';
  if (union === 'blacklist') return 1 - 0.4 * Math.min(1, org * 2);
  if (union === 'recognize') return scheduleBroken(c) ? 1 + 3 * org : 1 - 0.5 * org;
  // Organised men left alone walk out more readily than unorganised ones.
  return 1 + 0.4 * org;
}

/** A recognised brotherhood's men paid under the going rate: the road has broken its schedule. */
export function scheduleBroken(c: CompanyState): boolean {
  return (c.unions ?? 'tolerate') === 'recognize' && (['enginemen', 'trainmen'] as CraftGroup[]).some((g) => groupPay(c, g) < -0.02);
}

/** Extra months a strike lasts when the road fights the brotherhoods. */
export function strikeLength(c: CompanyState): number {
  const union = c.unions ?? 'tolerate';
  return union === 'blacklist' ? 2 : union === 'recognize' ? -1 : 0;
}

/** The group with the worst grievance, for the strike notice: the worst paid against the scale, or the trainmen by default. */
export function aggrieved(c: CompanyState): CraftGroup {
  let worst: CraftGroup = 'trainmen';
  let low = groupPay(c, worst);
  for (const g of GROUPS) {
    if (g === 'office') continue;
    if (groupPay(c, g) < low - 1e-9) {
      worst = g;
      low = groupPay(c, g);
    }
  }
  return worst;
}

/** How the men of a group feel, from the road's temper and how their pay stands against the rest. */
export function groupMorale(c: CompanyState, g: CraftGroup): number {
  return Math.max(0, Math.min(1, (c.morale ?? 0.6) + 1.5 * ((c.payScale?.[g] ?? 0) - differentialCost(c))));
}

// The workforce and payroll.

export interface CraftLine {
  id: string;
  label: string;
  department: Department;
  group: CraftGroup;
  headcount: number;
  /** A day's pay, in the scenario's money. */
  dailyPay: number;
  /** What the trade was paid last month. */
  monthlyPayroll: number;
}

/**
 * The Railway Mania's accounts run about four times the receipts the English
 * lines really took, so its men are paid at four times the day rates of 1844
 * to keep the number of them near what the lines employed.
 */
export const MANIA_PAY_SCALE = 4;

/** A German day's pay, in thalers, against an American one of 1865 in dollars. */
export const GERMAN_PAY = 0.6;

/** A Japanese day's pay in yen, against the same. A track hand had about 25 sen, and an engine driver a yen or a little under. */
export const JAPANESE_PAY = 0.24;

/** A trade's day rate, at the road's scale, the year's prices and the going wage along its line. */
export function dayRate(state: Pick<RailGameState, 'costLevel' | 'scenarioId'>, c: CompanyState, k: Craft, wage = 1): number {
  const base = isBritain(state.scenarioId) ? k.payGB * MANIA_PAY_SCALE : k.pay * (isGermany(state.scenarioId) ? GERMAN_PAY : isJapan(state.scenarioId) ? JAPANESE_PAY : 1);
  return base * (state.costLevel ?? 1) * (1 + groupPay(c, k.group)) * wage;
}

/** The trades the road has this year: no telegraph operators before the train order. */
export function craftsAt(state: Pick<RailGameState, 'year'>): Craft[] {
  return CRAFTS.filter((k) => !k.from || state.year >= k.from);
}

/** The payroll last month, split into what the operating trades and the section gangs were paid. `wage` is the going wage along the line. */
export function payrollOf(c: CompanyState, wage = 1): { operating: number; track: number } {
  const r = c.results.at(-1) as (CompanyState['results'][number] & { renewal?: number }) | undefined;
  if (!r) return { operating: 0, track: 0 };
  // Running costs already carry the pay scale: wages are 40% of them at the going rate, and their share grows as pay rises.
  const L = (1 + generalLevel(c) + differentialCost(c)) * wage - 1;
  const share = (OPERATING_LABOR_SHARE * (1 + L)) / (1 + OPERATING_LABOR_SHARE * L);
  return { operating: share * r.runningCost, track: ((TRACK_LABOR_SHARE * wage) / regionalUpkeep(wage)) * Math.max(0, r.upkeep - (r.renewal ?? 0)) };
}

/**
 * The road's men by trade, from last month's accounts: each trade's share of
 * its department's payroll at its own day rate. Empty before the first month.
 */
export function workforce(state: RailGameState, railroad: string): CraftLine[] {
  const c = state.companies[railroad];
  if (!c) return [];
  const wage = roadWage(state, railroad);
  const pay = payrollOf(c, wage);
  const crafts = craftsAt(state);
  const label = (k: Craft) => inNation(state.scenarioId, undefined, k.british, k.german, k.japanese ?? k.german) ?? k.label;
  const weight = (track: boolean) => crafts.filter((k) => (k.department === 'way') === track).reduce((s, k) => s + k.share * dayRate(state, c, k, wage), 0);
  const wOp = weight(false);
  const wTrack = weight(true);
  return crafts.map((k) => {
    const rate = dayRate(state, c, k, wage);
    const track = k.department === 'way';
    const pool = track ? pay.track : pay.operating;
    const w = track ? wTrack : wOp;
    const monthlyPayroll = w > 0 ? (pool * k.share * rate) / w : 0;
    return { id: k.id, label: label(k), department: k.department, group: k.group, headcount: rate > 0 ? Math.round(monthlyPayroll / (rate * WORKDAYS)) : 0, dailyPay: rate, monthlyPayroll };
  });
}

/** Last month's payroll by head of expense. */
export function departmentPayroll(state: RailGameState, railroad: string): Record<Department, number> {
  const out: Record<Department, number> = { way: 0, motive: 0, cars: 0, transportation: 0, general: 0 };
  for (const l of workforce(state, railroad)) out[l.department] += l.monthlyPayroll;
  return out;
}

/** Last month's payroll in all. */
export function totalPayroll(state: RailGameState, railroad: string): number {
  const p = payrollOf(state.companies[railroad]!, roadWage(state, railroad));
  return p.operating + p.track;
}

/** What the benefits cost a month, at last month's payroll. */
export function benefitsCost(state: RailGameState, railroad: string): number {
  const c = state.companies[railroad];
  if (!c || c.controller !== PLAYER) return 0;
  const share = benefitsOf(c).reduce((s, b) => s + b.cost, 0) + ((c.unions ?? 'tolerate') === 'blacklist' ? BLACKLIST_COST : 0);
  return Math.round(totalPayroll(state, railroad) * share);
}

/** Pay the benefits and the spotters. Mutates the state. */
export function laborMonth(state: RailGameState): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    const cost = benefitsCost(state, id);
    if (cost > 0) c.treasury -= cost;
  }
}

// Setting the policies.

export type LaborPolicy =
  | { kind: 'payScale'; group: CraftGroup; value: number }
  | { kind: 'hours'; value: Hours }
  | { kind: 'discipline'; value: Discipline }
  | { kind: 'benefit'; benefit: BenefitId; on: boolean }
  | { kind: 'unions'; value: UnionPolicy };

/** Why a policy cannot be set, or null. */
export function laborPolicyProblem(state: RailGameState, railroad: string, p: LaborPolicy): string | null {
  const c = state.companies[railroad];
  if (!c || c.controller !== PLAYER) return 'You do not run this road.';
  switch (p.kind) {
    case 'payScale':
      return GROUPS.includes(p.group) && DIFFERENTIALS.some((d) => Math.abs(d - p.value) < 1e-9) ? null : 'Not a pay scale.';
    case 'hours':
      return p.value === 0 || p.value === 1 || p.value === 2 ? null : 'Not a working day.';
    case 'discipline':
      if (!(p.value in DISCIPLINE)) return 'Not a discipline.';
      return p.value === 'brown' && state.year < BROWN_FROM && nationOf(state.scenarioId) === 'us' ? `No road keeps its men's records that way before ${BROWN_FROM}.` : null;
    case 'benefit':
      if (!BENEFITS.some((b) => b.id === p.benefit)) return 'Not a benefit.';
      return p.on && !benefitAvailable(state, p.benefit) ? 'No road offers that yet.' : null;
    case 'unions':
      if (!(p.value in UNION_LABEL)) return 'Not a policy.';
      return p.value === 'recognize' && !canRecognize(state) ? 'There are no brotherhoods yet to recognize.' : null;
  }
}

/** Set a labor policy. Mutates the company; the caller checks laborPolicyProblem first. */
export function setLaborPolicy(c: CompanyState, p: LaborPolicy): void {
  switch (p.kind) {
    case 'payScale': {
      const scale = { ...c.payScale };
      if (Math.abs(p.value) < 1e-9) delete scale[p.group];
      else scale[p.group] = p.value;
      c.payScale = Object.keys(scale).length ? scale : undefined;
      if (!c.payScale) delete c.payScale;
      break;
    }
    case 'hours':
      c.hours = p.value;
      break;
    case 'discipline':
      c.discipline = p.value;
      break;
    case 'benefit': {
      const set = new Set(c.benefits ?? []);
      if (p.on) set.add(p.benefit);
      else set.delete(p.benefit);
      c.benefits = BENEFITS.map((b) => b.id).filter((b) => set.has(b));
      break;
    }
    case 'unions':
      c.unions = p.value;
      break;
  }
}
