import { isBritain } from './era';
import { wageLevel } from './executives';
import { roadWage } from './wageBook';
import { benefitsCost, OPERATING_LABOR_SHARE, payrollOf, TRACK_LABOR_SHARE, workforce, type CraftLine, type Department } from './labor';
import { fuelFactor } from './technology';
import { facilitiesOf, WORKS, type WorkKind } from './works';
import { plantOf, worldOf, type RailGameState } from './railGame';
import { railIndex } from './railPrice';
import type { MonthResult } from './operations';

// What it costs to work a railroad, taken apart the way the road's own annual
// report took it apart. The month's running cost and upkeep are worked out in
// operations.ts as two lump sums; this splits them, after the fact, into the
// heads a superintendent of the day reported under: maintenance of way, motive
// power, maintenance of cars, conducting transportation and general expenses.
// Nothing here changes what a road earns or spends: every line adds back up to
// the expenses in the accounts.

export type { Department };
export const DEPARTMENTS: Department[] = ['way', 'motive', 'cars', 'transportation', 'general'];

/** The heads of the annual report, as American and British roads named them. */
export const DEPARTMENT_LABEL: Record<Department, { us: string; uk: string; blurb: string }> = {
  way: { us: 'Maintenance of Way and Structures', uk: 'Maintenance of Way and Works', blurb: 'The section gangs, and the rails, ties, ballast, bridges and buildings they keep up.' },
  motive: { us: 'Motive Power', uk: 'Locomotive Power', blurb: 'The engine crews and roundhouse men, the fuel the engines burn, and the repair of the engines.' },
  cars: { us: 'Maintenance of Cars', uk: 'Carriage and Wagon Repairs', blurb: 'The car shops, with their carpenters, painters and smiths, and the timber, iron and paint they use.' },
  transportation: { us: 'Conducting Transportation', uk: 'Traffic Charges', blurb: 'The train and station men, oil, lamps and tickets, and what the road pays out for goods lost and people hurt.' },
  general: { us: 'General Expenses', uk: 'General Charges', blurb: 'The officers and the general office, counsel, insurance, rents, and the taxes on the property.' },
};

export const departmentLabel = (state: Pick<RailGameState, 'scenarioId'>, d: Department) => (isBritain(state.scenarioId) ? DEPARTMENT_LABEL[d].uk : DEPARTMENT_LABEL[d].us);

/** How the wage bill in the running costs falls between the departments, for a road of the 1860s, where the labor model has no figures yet. */
export const RUNNING_WAGE_SPLIT: Record<Exclude<Department, 'way'>, number> = { motive: 0.3, cars: 0.12, transportation: 0.45, general: 0.13 };

/** Share of a month's running cost that is wages, with the road's wage level: the level moves only the wage part. */
export function runningWageShare(level: number): number {
  return (OPERATING_LABOR_SHARE * (1 + level)) / (1 + OPERATING_LABOR_SHARE * level);
}

/**
 * What the wage bill comes to, by department, for months of these results:
 * the running wages at this share of the running cost, split between the
 * departments as given, and the section gangs' share of the track upkeep.
 */
export function wageBill(results: Pick<MonthResult, 'runningCost' | 'upkeep' | 'renewal'>[], share: number, split: Record<Exclude<Department, 'way'>, number> = RUNNING_WAGE_SPLIT): Record<Department, number> {
  const running = results.reduce((s, r) => s + r.runningCost, 0) * share;
  const track = results.reduce((s, r) => s + Math.max(0, trackUpkeep(r)), 0) * TRACK_LABOR_SHARE;
  return {
    way: track,
    motive: running * split.motive,
    cars: running * split.cars,
    transportation: running * split.transportation,
    general: running * split.general,
  };
}

/** The month's upkeep of the track and buildings themselves, without new engines, cars and shops. */
export function trackUpkeep(r: Pick<MonthResult, 'upkeep' | 'renewal'>): number {
  return r.upkeep - (r.renewal ?? 0);
}

// The running costs that are not wages, by their usual weight on a road of the
// 1860s. Fuel moves with the engines the road runs.
type Goods = 'fuel' | 'engineRepairs' | 'carRepairs' | 'supplies' | 'claims' | 'taxes' | 'sundries';
const RUNNING_GOODS: Record<Goods, { weight: number; department: Department; label: string; ukLabel?: string; blurb: string }> = {
  fuel: { weight: 0.2, department: 'motive', label: 'Fuel for engines', blurb: 'Burned in the fireboxes. Newer engines burn less for the same work.' },
  engineRepairs: { weight: 0.07, department: 'motive', label: 'Engine repair materials', blurb: 'Tubes, tires, boiler plate, brass and castings for the shops.' },
  carRepairs: { weight: 0.06, department: 'cars', label: 'Car repair materials', ukLabel: 'Carriage and wagon repair materials', blurb: 'Lumber, wheels, axles, couplers, glass and paint.' },
  supplies: { weight: 0.07, department: 'transportation', label: 'Oil, waste, lamps and stationery', blurb: 'Lubricating oil and cotton waste for the journals, lamp oil, tickets and way-bills.' },
  claims: { weight: 0.05, department: 'transportation', label: 'Loss, damage and injuries', blurb: 'Goods lost or spoiled in the cars, stock killed on the track, and men and passengers hurt.' },
  taxes: { weight: 0.06, department: 'general', label: 'Taxes', blurb: 'On the road\'s property in the counties and states it crosses.' },
  sundries: { weight: 0.09, department: 'general', label: 'Counsel, insurance and rents', blurb: 'Legal fees, fire insurance on the shops and depots, advertising and rented track and offices.' },
};

/** Track upkeep that is not wages, by weight. Rails weigh less on a road laid with steel, which lasts three times as long. */
const TRACK_GOODS = {
  rails: { weight: 0.22, label: 'Rails', blurb: 'Rails renewed as they wear and split.' },
  ties: { weight: 0.15, label: 'Ties', ukLabel: 'Sleepers', blurb: 'Wooden ties rot out in seven or eight years.' },
  structures: { weight: 0.13, label: 'Bridges, depots and shops', ukLabel: 'Bridges, stations and sheds', blurb: 'Repairs to the bridges, culverts, stations, shops, fences and water tanks.' },
  ballast: { weight: 0.05, label: 'Ballast, tools and switches', blurb: 'Gravel and cinders, frogs and switch stands, picks and shovels.' },
} as const;

/** A price by year, straight between the years given. */
function priceAt(table: [number, number][], year: number): number {
  if (year <= table[0]![0]) return table[0]![1];
  for (let i = 1; i < table.length; i++) {
    const [y1, p1] = table[i]!;
    if (year <= y1) {
      const [y0, p0] = table[i - 1]!;
      return p0 + ((p1 - p0) * (year - y0)) / (y1 - y0);
    }
  }
  return table.at(-1)![1];
}

// What a railroad paid for its goods, by year. American prices are in dollars
// at the mill, mine or wood-lot; British in pounds.
const US_PRICES = {
  ironRail: [[1840, 60], [1847, 70], [1853, 80], [1860, 58], [1865, 100], [1870, 72], [1875, 47], [1880, 49], [1890, 28]] as [number, number][],
  steelRail: [[1867, 166], [1870, 107], [1873, 120], [1875, 69], [1878, 42], [1880, 68], [1883, 38], [1885, 29], [1890, 32], [1900, 32]] as [number, number][],
  coal: [[1840, 3], [1855, 2.5], [1865, 4], [1870, 3], [1880, 2], [1890, 1.6], [1900, 1.4]] as [number, number][],
  wood: [[1840, 1.75], [1855, 2.5], [1865, 4], [1880, 3]] as [number, number][],
  ties: [[1840, 0.25], [1855, 0.3], [1865, 0.5], [1880, 0.4], [1900, 0.45]] as [number, number][],
};
const UK_PRICES = {
  ironRail: [[1840, 7], [1844, 8], [1845, 12], [1847, 9], [1850, 5.5], [1860, 6.5]] as [number, number][],
  coke: [[1840, 0.7], [1850, 0.6], [1860, 0.65]] as [number, number][],
  ties: [[1840, 0.15], [1860, 0.15]] as [number, number][],
};

/** Year American roads had mostly gone over from wood to coal. Western and Indiana roads burned wood longer, but the figure is for the country. */
export const COAL_YEAR = 1865;

export interface Quantity {
  amount: number;
  unit: string;
  /** Price of one unit. */
  price: number;
}

export interface CostLine {
  id: string;
  label: string;
  /** Spent over the period, in the scenario's money. Negative where the road saved by making do. */
  amount: number;
  wages?: boolean;
  /** For goods bought by the unit, what the amount buys. */
  quantity?: Quantity;
  /** For wages, the trades paid them: men on the rolls now, their day rate, and their pay over the period. */
  crafts?: (Pick<CraftLine, 'id' | 'label' | 'headcount' | 'dailyPay'> & { payroll: number })[];
  blurb?: string;
}

export interface DepartmentCosts {
  id: Department;
  label: string;
  blurb: string;
  amount: number;
  wages: number;
  lines: CostLine[];
}

export interface CostBreakdown {
  /** Months the figures cover: twelve, or fewer for a young road. */
  months: number;
  gross: number;
  expenses: number;
  wages: number;
  /** Men on the rolls now. */
  men: number;
  /** Relief fund, hospital, pensions and the like over the period: paid from the treasury, outside the working expenses. */
  benefits: number;
  /** Everything bought from outside: fuel, rails, ties and the rest. */
  goods: number;
  /** New engines, cars and shops above ordinary renewals, or what making do saved. */
  newPlant: number;
  departments: DepartmentCosts[];
  /** The road's works, with what they do for it. */
  works: { kind: WorkKind; city: string; label: string }[];
}

/** The road's expenses over the last months, or over the `rows` given, taken apart by department and by what the money went on. */
export function costBreakdown(state: RailGameState, railroad: string, months = 12, rows?: MonthResult[]): CostBreakdown {
  const c = state.companies[railroad]!;
  const world = worldOf(state);
  const rr = world.network.railroads.get(railroad);
  const recent = rows ?? c.results.slice(-months);
  const mania = isBritain(state.scenarioId);
  const level = wageLevel(c);
  const year = state.year;

  const sum = (f: (r: MonthResult) => number) => recent.reduce((s, r) => s + f(r), 0);
  const running = sum((r) => r.runningCost);
  const track = sum(trackUpkeep);
  const works = sum((r) => r.renewalWorks ?? 0);
  const rolling = sum((r) => r.renewal ?? 0) - works;
  // The labor model knows the trades and their pay; its last month sets the wage share and how the running wages split.
  const crafts = workforce(state, railroad);
  const last = c.results.at(-1);
  const pay = payrollOf(c, roadWage(state, railroad));
  const share = last && last.runningCost > 0 && pay.operating > 0 ? pay.operating / last.runningCost : runningWageShare(level);
  const byDept = (d: Department) => crafts.filter((k) => k.department === d).reduce((s, k) => s + k.monthlyPayroll, 0);
  const opPay = crafts.filter((k) => k.department !== 'way').reduce((s, k) => s + k.monthlyPayroll, 0);
  const split = opPay > 0 ? { motive: byDept('motive') / opPay, cars: byDept('cars') / opPay, transportation: byDept('transportation') / opPay, general: byDept('general') / opPay } : RUNNING_WAGE_SPLIT;
  const wages = wageBill(recent, share, split);
  const runningWages = running * share;

  // Running goods, by weight, with fuel moved by the engines the road runs.
  const plant = plantOf(state, railroad, world);
  const fuelMult = fuelFactor(plant.tech, plant.rails, world.scenario.startYear);
  const weights = Object.fromEntries(Object.entries(RUNNING_GOODS).map(([k, g]) => [k, g.weight * (k === 'fuel' ? fuelMult : 1)])) as Record<Goods, number>;
  const weightSum = Object.values(weights).reduce((s, w) => s + w, 0);
  const goodsPool = running - runningWages;

  // Track goods, with rails lighter on steel.
  const miles = rr?.segments.reduce((s, seg) => s + seg.miles, 0) ?? 0;
  const steel = miles > 0 ? (rr!.segments.reduce((s, seg) => s + (seg.rail === 'steel' ? seg.miles : 0), 0) / miles) : 0;
  const railsNow = railIndex(state);
  const trackWeights = {
    rails: TRACK_GOODS.rails.weight * (1 - 0.55 * steel) * railsNow,
    ties: TRACK_GOODS.ties.weight,
    structures: TRACK_GOODS.structures.weight,
    ballast: TRACK_GOODS.ballast.weight,
  };
  const trackWeightSum = Object.values(trackWeights).reduce((s, w) => s + w, 0);
  const trackPool = track - wages.way;

  const lines: Record<Department, CostLine[]> = { way: [], motive: [], cars: [], transportation: [], general: [] };
  const wageLabel: Record<Department, string> = {
    way: mania ? 'Platelayers and gangers' : 'Section gangs and bridge carpenters',
    motive: mania ? 'Enginemen, firemen and shed men' : 'Engineers, firemen and roundhouse men',
    cars: mania ? 'Carriage and wagon shop men' : 'Car shop men',
    transportation: mania ? 'Guards, porters, policemen and clerks' : 'Conductors, brakemen, station and telegraph men',
    general: mania ? 'Officers and the secretary\'s office' : 'Officers and the general office',
  };
  for (const d of DEPARTMENTS) {
    const ks = crafts.filter((k) => k.department === d);
    const pool = ks.reduce((s, k) => s + k.monthlyPayroll, 0);
    lines[d].push({
      id: `wages-${d}`, label: wageLabel[d], amount: wages[d], wages: true,
      crafts: pool > 0 ? ks.map((k) => ({ id: k.id, label: k.label, headcount: k.headcount, dailyPay: k.dailyPay, payroll: (wages[d] * k.monthlyPayroll) / pool })) : undefined,
    });
  }

  for (const [k, g] of Object.entries(RUNNING_GOODS) as [Goods, (typeof RUNNING_GOODS)[Goods]][]) {
    const amount = weightSum > 0 ? (goodsPool * weights[k]) / weightSum : 0;
    lines[g.department].push({ id: k, label: mania && g.ukLabel ? g.ukLabel : g.label, amount, blurb: g.blurb, quantity: k === 'fuel' ? fuelQuantity(amount, year, mania) : undefined });
  }
  for (const [k, g] of Object.entries(TRACK_GOODS) as [keyof typeof TRACK_GOODS, (typeof TRACK_GOODS)[keyof typeof TRACK_GOODS]][]) {
    const amount = trackWeightSum > 0 ? (trackPool * trackWeights[k]) / trackWeightSum : 0;
    const label = mania && 'ukLabel' in g ? g.ukLabel : g.label;
    const quantity = k === 'rails' ? railQuantity(amount, year, mania, steel, railsNow) : k === 'ties' ? tieQuantity(amount, year, mania) : undefined;
    lines.way.push({ id: k, label, amount, blurb: g.blurb, quantity });
  }
  if (Math.round(rolling) !== 0) {
    lines.motive.push({ id: 'new-engines', label: rolling > 0 ? 'New engines and cars' : 'Saved by patching up old engines and cars', amount: rolling, blurb: 'Bought on the superintendent\'s budget above ordinary renewals, or put off by making do.' });
  }
  if (Math.round(works) !== 0) {
    lines.way.push({ id: 'new-shops', label: works > 0 ? 'New shops and stations' : 'Saved by letting the shops go', amount: works, blurb: 'Built on the chief engineer\'s budget above ordinary repairs, or put off by making do.' });
  }

  const departments = DEPARTMENTS.map((d): DepartmentCosts => {
    const ls = lines[d].filter((l) => Math.round(l.amount) !== 0 || l.wages);
    return {
      id: d,
      label: departmentLabel(state, d),
      blurb: DEPARTMENT_LABEL[d].blurb,
      amount: ls.reduce((s, l) => s + l.amount, 0),
      wages: wages[d],
      lines: ls,
    };
  });
  const wageTotal = DEPARTMENTS.reduce((s, d) => s + wages[d], 0);
  const expenses = sum((r) => r.expenses);
  return {
    months: recent.length,
    gross: sum((r) => r.gross),
    expenses,
    wages: wageTotal,
    men: crafts.reduce((s, k) => s + k.headcount, 0),
    benefits: benefitsCost(state, railroad) * recent.length,
    goods: goodsPool + trackPool,
    newPlant: rolling + works,
    departments,
    works: facilitiesOf(state, railroad).map((f) => ({ kind: f.kind, city: world.network.cities.get(f.city)?.name ?? f.city, label: WORKS[f.kind]?.label ?? f.kind })),
  };
}

function fuelQuantity(amount: number, year: number, mania: boolean): Quantity | undefined {
  if (amount <= 0) return undefined;
  if (mania) return per(amount, 'tons of coke', priceAt(UK_PRICES.coke, year));
  return year < COAL_YEAR ? per(amount, 'cords of wood', priceAt(US_PRICES.wood, year)) : per(amount, 'tons of coal', priceAt(US_PRICES.coal, year));
}

function railQuantity(amount: number, year: number, mania: boolean, steel: number, market: number): Quantity | undefined {
  if (amount <= 0) return undefined;
  if (mania) return per(amount, 'tons of iron rails', priceAt(UK_PRICES.ironRail, year));
  if (steel > 0.5) return per(amount, 'tons of steel rails', priceAt(US_PRICES.steelRail, year) * market);
  return per(amount, 'tons of iron rails', priceAt(US_PRICES.ironRail, year) * market);
}

function tieQuantity(amount: number, year: number, mania: boolean): Quantity | undefined {
  if (amount <= 0) return undefined;
  return per(amount, mania ? 'sleepers' : 'ties', priceAt(mania ? UK_PRICES.ties : US_PRICES.ties, year));
}

const per = (amount: number, unit: string, price: number): Quantity => ({ amount: Math.round(amount / price), unit, price });
