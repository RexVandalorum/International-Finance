import { isJapan, isWorldMap, nationOf, stageOf, type Nation } from './era';
import type { BlocId, BlocSpec } from './blocs';
import type { MemberRole } from './members';

// How the politics of the trunk line states are fitted to other countries
// (roadmap step 7.7). A house everywhere has the same seven interests, but
// they are not the same men: the farmers' place is taken by the landed
// interest at Westminster, by the Junkers in the Prussian chamber and by the
// landlords in a Japanese assembly. The parties, the titles, the man who can
// be sent to jail and the words for all of it change with the country.

type Words = Pick<BlocSpec, 'plural' | 'one' | 'tip'> & { rail?: number };

const BRITISH: Partial<Record<BlocId, Words>> = {
  farm: { plural: 'Landed Interest', one: 'Landowner', rail: -0.05, tip: 'Squires and younger sons. Want a high price for the land, a station near the house and no smoke in the park' },
  works: { plural: 'Manufacturers', one: 'Manufacturer', tip: 'Mill owners, ironmasters and coal owners. Want cheap carriage to the ports, and a second line to keep the first one honest' },
  labor: { plural: 'Working Men', one: 'Workingmen\'s Member', tip: 'Few until working men had the vote, in 1867 in the towns and 1884 in the counties. Want shorter hours and safe brakes' },
  trade: { plural: 'Traders', one: 'Trader', rail: -0.05, tip: 'Want lower rates and a court to complain to' },
  money: { plural: 'City Men', one: 'City Man', tip: 'Bankers and brokers. Hold the debentures, and want dividends' },
  reform: { plural: 'Radicals', one: 'Radical', rail: -0.4, tip: 'Want cheap trains, published rates and the state\'s hand on the companies' },
  rail: { plural: 'Railway Directors', one: 'Railway Director', tip: 'Sit on the boards of railway companies, on both sides of the House, and vote together on railway bills' },
};

const GERMAN: Partial<Record<BlocId, Words>> = {
  farm: { plural: 'Landowners', one: 'Landowner', rail: 0, tip: 'East of the Elbe they are Junkers. Want their rye carried cheaply and Russian rye carried dear' },
  works: { plural: 'Industrialists', one: 'Industrialist', tip: 'Ironmasters, mine owners and mill owners. Want low rates on coal and ore, and orders for rails' },
  labor: { plural: 'Workers', one: 'Workers\' Deputy', rail: -0.2, tip: 'Few in a chamber where votes are weighed by taxes, and more in the Reichstag. Want shorter hours and the right to a union' },
  trade: { plural: 'Merchants', one: 'Merchant', tip: 'Shippers and dealers of the ports and the fairs. Want more lines and one tariff for all of them' },
  money: { plural: 'Bankers', one: 'Banker', tip: 'Place the shares and the state loans. Want concessions and a guarantee on the interest' },
  reform: { plural: 'Reformers', one: 'Reformer', rail: -0.45, tip: 'Want concessions given in the open. In 1873 Eduard Lasker read out in the chamber how some had been got' },
  rail: { plural: 'Railroad Men', one: 'Railroad Man', tip: 'Directors of private lines, and officials with shares in them' },
};

const JAPANESE: Partial<Record<BlocId, Words>> = {
  farm: { plural: 'Landlords', one: 'Landlord', rail: 0, tip: 'Pay the land tax and until 1925 have most of the votes. Want the tax lower, and a station' },
  works: { plural: 'Mill Owners', one: 'Mill Owner', tip: 'Spinners and reelers. Want coal and cotton in and yarn out, at low rates' },
  labor: { plural: 'Workers', one: 'Workers\' Member', rail: -0.2, tip: 'Have no vote until 1925. Want a union, and pay that keeps up with rice' },
  trade: { plural: 'Merchants', one: 'Merchant', tip: 'Want more lines, more trains and goods that arrive when they are promised' },
  money: { plural: 'Great Houses', one: 'Man of a Great House', tip: 'Mitsui, Mitsubishi and the rest, which the papers come to call the zaibatsu. Want the roads to pay' },
  reform: { plural: 'Reformers', one: 'Reformer', rail: -0.4, tip: 'Want clean elections, low fares and the trunk lines in the state\'s hands' },
  rail: { plural: 'Branch Line Men', one: 'Branch Line Man', rail: 0.6, tip: 'The party machine. They promise each district a line and count the votes along it' },
};

const WORLD: Partial<Record<BlocId, Words>> = {
  farm: { plural: 'Landowners', one: 'Landowner', rail: -0.1, tip: 'Want lines to their estates and low rates to the ports' },
  labor: { plural: 'Labor', one: 'Workingman', tip: 'Want shorter hours, safe cars and a union. Remember every strike that was broken' },
  reform: { plural: 'Reformers', one: 'Reformer', tip: 'Want published rates, no free passes and no bought votes' },
};

/** The seven interests as this country knows them. */
export function blocsFor(scenarioId: string, american: Record<BlocId, BlocSpec>): Record<BlocId, BlocSpec> {
  const by: Record<Nation, Partial<Record<BlocId, Words>>> = { us: isWorldMap(scenarioId) ? WORLD : {}, gb: BRITISH, de: GERMAN, jp: JAPANESE };
  const words = by[nationOf(scenarioId)];
  return Object.fromEntries(Object.entries(american).map(([k, b]) => [k, { ...b, ...words[k as BlocId] }])) as Record<BlocId, BlocSpec>;
}

/** The parties of nobody: a sovereign's ministers, a governor's officials. A house that is all theirs was not elected. */
const GOVERNMENTS = new Set(['dGV', 'jGV', 'wGV']);
export const isElected = (seats: Record<string, number>): boolean => Object.entries(seats).some(([k, n]) => n > 0 && !GOVERNMENTS.has(k));

/** The parties of the working men, whose members are all labor's whatever the town. */
const LABOR_PARTIES = new Set(['LB', 'dSD', 'jPR']);
export function laborSeats(seats: Record<string, number>): number {
  const of = Object.values(seats).reduce((a, n) => a + n, 0) || 1;
  return Object.entries(seats).reduce((a, [k, n]) => a + (LABOR_PARTIES.has(k) ? n : 0), 0) / of;
}

type Lean = Record<BlocId, number>;
const LABOR_LEAN: Lean = { labor: 40, reform: 1, farm: 0.05, trade: 0.05, works: 0.02, money: 0.02, rail: 0.02 };
const TORY: Lean = { farm: 1.6, works: 0.8, labor: 0.3, trade: 0.7, money: 1.2, reform: 0.1, rail: 1.1 };
const LIBERAL: Lean = { farm: 0.7, works: 1.4, labor: 1.2, trade: 1.3, money: 1, reform: 1.8, rail: 1 };
const LEANS: Record<string, Lean> = {
  T: TORY, W: LIBERAL, L: LIBERAL, PL: LIBERAL,
  UL: { farm: 1.2, works: 1.3, labor: 0.4, trade: 1, money: 1.5, reform: 0.5, rail: 1.1 },
  RP: { farm: 1.7, works: 0.3, labor: 1, trade: 0.9, money: 0.2, reform: 1.2, rail: 0.3 },
  dKO: { farm: 1.7, works: 0.5, labor: 0.1, trade: 0.4, money: 0.4, reform: 0.4, rail: 0.7 },
  dFK: { farm: 1.2, works: 1.7, labor: 0.1, trade: 0.5, money: 1.2, reform: 0.4, rail: 1.5 },
  dZE: { farm: 1.3, works: 0.7, labor: 1.3, trade: 0.8, money: 0.4, reform: 0.9, rail: 0.5 },
  jSE: { farm: 1.2, works: 0.8, labor: 0.2, trade: 0.8, money: 1.1, reform: 0.3, rail: 2.2 },
};
for (const k of ['dAL', 'dNL', 'dLR']) LEANS[k] = { farm: 0.6, works: 1.7, labor: 0.3, trade: 1.2, money: 1.6, reform: 0.6, rail: 1.4 };
for (const k of ['dFP', 'dLZ', 'dLU', 'dFR', 'dVP', 'dFV', 'dSV', 'dPV', 'dDE']) LEANS[k] = { farm: 0.5, works: 1.1, labor: 1, trade: 1.7, money: 1, reform: 1.9, rail: 0.7 };
for (const k of ['jKA', 'jDO', 'jMI']) LEANS[k] = { farm: 0.7, works: 1.5, labor: 0.5, trade: 1.6, money: 1.5, reform: 1.5, rail: 0.6 };
LEANS.dCA = LEANS.dZE!;
LEANS.jSH = LEANS.jSE!;
for (const k of LABOR_PARTIES) LEANS[k] = LABOR_LEAN;

/** How a party's men lean among the interests outside America. Undefined where the American rule serves, or nobody has said. */
export function leanAbroad(scenarioId: string, party: string, bloc: BlocId): number | undefined {
  if (nationOf(scenarioId) === 'us' && !isWorldMap(scenarioId)) return undefined;
  return LEANS[party]?.[bloc] ?? 1;
}

/** Where the men of a party went when it broke up or changed its name. */
const JOINED_ABROAD: Record<Exclude<Nation, 'us'>, Record<string, string>> = {
  gb: { W: 'L', PL: 'L' },
  de: { dFP: 'dFR', dLU: 'dFR', dFR: 'dVP', dVP: 'dPV', dFV: 'dPV', dSV: 'dPV', dLZ: 'dFP', dDE: 'dFP', dAL: 'dNL', dLR: 'dNL', dCA: 'dZE' },
  jp: { jJI: 'jKS', jKS: 'jSE', jKA: 'jDO', jTA: 'jCH', jCH: 'jKK', jKK: 'jIN', jSH: 'jMI', jDO: 'jMI', jSE: 'jYO', jMI: 'jYO', jPR: 'jYO', jSW: 'jYO', jIN: 'jYO' },
};
export const joinedIn = (scenarioId: string, american: Record<string, string>): Record<string, string> => {
  const n = nationOf(scenarioId);
  return n === 'us' ? (isWorldMap(scenarioId) ? {} : american) : JOINED_ABROAD[n];
};

export function roleTitles(scenarioId: string, american: Record<MemberRole, string>): Record<MemberRole, string> {
  const n = nationOf(scenarioId);
  if (n === 'gb') return { speaker: 'Chairman of Ways and Means', chairman: 'Committee chairman', leader: 'Government whip', minority: 'Opposition whip', member: 'Member' };
  if (n === 'de') return { ...american, leader: 'Leader of the largest party', minority: 'Leader of the second party', member: 'Deputy' };
  if (n === 'jp') return { ...american, speaker: 'Chairman of the assembly', leader: 'Leader of the largest party', minority: 'Leader of the second party' };
  return isWorldMap(scenarioId) ? { ...american, speaker: 'President of the Chamber' } : american;
}

/**
 * Whether the man in an office sits in the house and votes there. A German
 * government's finance minister and railroad commissioner do not, nor does
 * the engineer of Japan's Railway Bureau.
 */
export function officeSits(scenarioId: string, office: string): boolean {
  if (office === 'governor') return false;
  const n = nationOf(scenarioId);
  return n === 'de' ? false : n === 'jp' ? office === 'speaker' : true;
}

/** Where the national papers are printed. */
export function capitalOf(scenarioId: string): string {
  const n = nationOf(scenarioId);
  if (n === 'gb') return 'London';
  if (n === 'jp') return 'Tokyo';
  if (n === 'de') return stageOf() ? 'Berlin' : 'Frankfurt';
  return isWorldMap(scenarioId) ? 'the capital' : 'Washington';
}

/** A state's house, as the papers write of it. */
export function houseIn(scenarioId: string, body: string): string {
  const n = nationOf(scenarioId);
  if (n === 'gb') return 'the House of Commons';
  return n === 'de' ? `the ${body === 'Prussia' ? 'Prussian' : body} chamber` : isJapan(scenarioId) ? `the ${body} assembly` : `the ${body} legislature`;
}

/** Whoever keeps the anger up on a rival's money. */
export function leagueIn(scenarioId: string, year: number): string {
  const n = nationOf(scenarioId);
  if (n === 'gb') return 'A Traders\' Association';
  if (n === 'de') return 'A Shippers\' Union';
  if (n === 'jp') return 'A League for Lower Fares';
  return isWorldMap(scenarioId) || year < 1870 ? 'A Shippers\' League' : 'An Anti-Monopoly League';
}
