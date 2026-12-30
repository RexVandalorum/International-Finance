import { baronPursed } from './purse';
import { hash } from './executives';
import type { WorksKind } from './industry';
import type { RailGameState } from './railGame';
import type { LineKind, ShippingLine, VesselClass } from './shipping';
import type { Baron } from './types';
import { hasCompanies, otherCosOf, shareFirms, type IndustryCo } from './worksCompany';

// What each rival baron has to do with industry and with ships, and how he
// goes about it. The men of history go where the record has them. The rest go
// by their aims, and a man with no real interest in such things stays out.
//
// A baron pays the prices you pay, out of his own purse, and nothing here
// gives him money. What he does each month is in baronIndustry.ts. This file
// imports only types from the works and the ships, so either may use it.

export interface Interests {
  /** The trades he goes into, the likeliest first. */
  trades: WorksKind[];
  /** Towns off his own roads where he has a footing. */
  seats?: string[];
  /** The most companies he starts, and how many more he may take from other men. */
  most: number;
  grabs: number;
  /** The ships he would run, from a port his road reaches. */
  line?: { kind: LineKind; home: string; cls: VesselClass; name: string; from?: number };
  /** How much of what the houses will lend on his works he takes, 0 to 1. */
  borrows: number;
  /** The part of a company he keeps once the public will buy the rest. */
  keeps: number;
  /** What he wants for his shares, over the market. */
  asks: number;
  /** He puts in more of his own money before he lets a company go. */
  stands?: boolean;
  /** He takes out every dollar a company earns. */
  milks?: boolean;
  /** His partner, whose roads serve him as his own would. */
  partner?: string;
}

/**
 * The men of history.
 *
 * Vanderbilt owned the Allaire Iron Works in New York from 1850 to 1869, and
 * had sold his ships to buy railroads. Drew ran the People's Line of
 * steamboats to Albany. Fisk became president of the Fall River boats in 1867,
 * and they were the Narragansett Steamship Company's from 1869. Thomson and Scott put
 * their own money in coal, iron and steel, and their road stood behind the
 * American Steamship Company of 1871, from Philadelphia to Liverpool. Garrett
 * lived by the Cumberland coal, rolled rails there, and sent steamers to
 * Liverpool from 1865. Forbes had owned the Mount Savage ironworks near
 * Cumberland. Gould bought coal lands beside the Erie. Dean Richmond was in
 * salt at Syracuse and in the lake trade at Buffalo. Lockwood was a banker,
 * and stays out.
 */
const OF_HISTORY: Record<string, Interests> = {
  vanderbilt: { trades: ['rollingmill', 'furnace', 'wharves'], most: 1, grabs: 2, borrows: 0.2, keeps: 0.51, asks: 1.6, stands: true },
  'wh-vanderbilt': { trades: ['colliery', 'rollingmill', 'wharves'], most: 1, grabs: 1, borrows: 0.2, keeps: 0.51, asks: 1.5, stands: true },
  richmond: { trades: ['saltworks', 'flourmill', 'wharves'], most: 1, grabs: 0, borrows: 0.4, keeps: 0.51, asks: 1.3 },
  drew: { trades: [], most: 0, grabs: 0, line: { kind: 'river', home: 'new-york', cls: 'packet', name: 'People\'s Line' }, borrows: 0.8, keeps: 0.4, asks: 1.2 },
  thomson: { trades: ['colliery', 'furnace', 'rollingmill'], most: 3, grabs: 1, line: { kind: 'ocean', home: 'philadelphia', cls: 'screwLiner', name: 'American Steamship Company', from: 1871 }, borrows: 0.7, keeps: 0.4, asks: 1.4, stands: true },
  scott: { trades: ['colliery', 'oilwells', 'furnace', 'rollingmill'], most: 3, grabs: 1, line: { kind: 'ocean', home: 'philadelphia', cls: 'screwLiner', name: 'American Steamship Company', from: 1871 }, borrows: 0.9, keeps: 0.35, asks: 1.3 },
  garrett: { trades: ['colliery', 'furnace', 'rollingmill', 'wharves'], most: 3, grabs: 1, line: { kind: 'ocean', home: 'baltimore', cls: 'screwLiner', name: 'Baltimore and Liverpool Steamship Company' }, borrows: 0.6, keeps: 0.45, asks: 1.5, stands: true },
  lockwood: { trades: [], most: 0, grabs: 0, borrows: 0, keeps: 0.51, asks: 1.2 },
  forbes: { trades: ['furnace', 'colliery', 'rollingmill'], seats: ['cumberland'], most: 1, grabs: 0, borrows: 0.1, keeps: 0.55, asks: 1.5, stands: true },
  gould: { trades: ['colliery', 'furnace', 'rollingmill'], most: 1, grabs: 2, borrows: 1, keeps: 0.3, asks: 1.25, milks: true },
  fisk: { trades: [], most: 0, grabs: 0, line: { kind: 'ocean', home: 'new-york', cls: 'coaster', name: 'Narragansett Steamship Company' }, borrows: 0.9, keeps: 0.4, asks: 1.2, partner: 'gould' },
};

/** A builder of roads is a builder of works too. */
const BUILDER = 0.5;
/** Below both of these, building and raiding, a man stays out of industry. */
const IDLE_BUILDING = 0.15;
const IDLE_RAIDING = 0.3;
const HEAVY: WorksKind[] = ['colliery', 'furnace', 'rollingmill', 'oilwells', 'sawmill', 'packing'];

/** What a baron has to do with industry, or nothing for a man who keeps out of it. */
export function interestsOf(b: Baron): Interests | undefined {
  if (b.firm) return undefined;
  const known = OF_HISTORY[b.id];
  if (known) return known.most || known.line ? known : undefined;
  const { aims } = b;
  if (!aims || (aims.building < IDLE_BUILDING && aims.raiding < IDLE_RAIDING)) return undefined;
  return {
    trades: HEAVY, most: aims.building >= BUILDER ? 3 : 1, grabs: aims.raiding >= 0.7 ? 2 : aims.raiding >= IDLE_RAIDING ? 1 : 0,
    borrows: Math.min(1, 0.2 + 0.8 * aims.aggression), keeps: 0.4, asks: 1.3 + 0.2 * aims.pooling, stands: aims.aggression < 0.6,
  };
}

/** The most lines of ships the barons run between them. */
export const MOST_LINES = 3;
/** The most of his ready money a baron puts into one venture. */
export const PURSE_PART = 0.25;
/** What his household takes of a baron's dividends. */
export const HOUSEHOLD_PART = 0.25;

/** Below this much ready money a baron is pressed, and will let a company go for little more than the market. */
const PRESSED = 200_000;
const PRESSED_ASKS = 1.05;

/** What a baron wants for his shares now, over the market. */
export function asksOf(state: Pick<RailGameState, 'baronCash'>, b: Baron): number | undefined {
  const asks = interestsOf(b)?.asks;
  return asks && (state.baronCash[b.id] ?? 0) < PRESSED ? PRESSED_ASKS : asks;
}

/**
 * How boldly a company other men run is managed, 0 to 1: how deep it borrows
 * to grow, and how little it keeps in its treasury against a bad year. A
 * baron's is run as he runs everything, and the rest are each their own.
 */
export function boldness(state: Pick<RailGameState, 'seed'>, co: Pick<IndustryCo, 'id' | 'baron'>, b?: Baron): number {
  const his = b && interestsOf(b);
  return his ? his.borrows : 0.3 + 0.7 * hash(`${co.id}|${state.seed}|bold`);
}

/** The treasury, against its capital, above which a company pays out all it earns. */
export const plenty = (bold: number): number => 0.35 - 0.27 * bold;

/** What a baron would put into one venture now. */
export const purseOf = (state: Pick<RailGameState, 'baronCash'>, id: string): number => Math.max(0, state.baronCash[id] ?? 0) * PURSE_PART;

/** Pay a baron, or with a negative sum take his money. Mutates the state. */
export function payBaron(state: Pick<RailGameState, 'baronCash'>, id: string, sum: number): void {
  state.baronCash[id] = (state.baronCash[id] ?? 0) + sum;
}

/** The part of his dividends a man of the Trunk Line Wars lives on, where it is not the usual one. */
const SPENDS: Record<string, number> = { vanderbilt: 0.15, drew: 0.12, forbes: 0.15, gould: 0.15, lockwood: 0.6, fisk: 0.8, 'wh-vanderbilt': 0.4 };

/** A dividend paid to a baron. Where works are companies his household lives on a part of it. Mutates the state. */
export function baronDividend(state: Pick<RailGameState, 'baronCash' | 'scenarioId'>, id: string, sum: number): void {
  payBaron(state, id, hasCompanies(state.scenarioId) ? sum * (1 - ((baronPursed(state) ? SPENDS[id] : undefined) ?? HOUSEHOLD_PART)) : sum);
}

type Firms = Partial<Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>>;

/** The companies a baron runs. */
export const companiesRunBy = (state: Firms, id: string): IndustryCo[] => otherCosOf(state).filter((c) => c.baron === id);
/** The lines of ships a baron runs. */
export const linesRunBy = (state: Firms, id: string): ShippingLine[] => (state.otherLines ?? []).filter((l) => l.baron === id);

/** The companies of yours a baron is buying into. */
export const siegesBy = (state: Firms, id: string) => shareFirms(state).filter((f) => f.baron === id && f.siege !== undefined);

/** Whether a baron has room for another company to take from somebody. */
export function mayGrab(state: Firms, b: Baron): boolean {
  const want = interestsOf(b);
  return !!want?.grabs && companiesRunBy(state, b.id).length + siegesBy(state, b.id).length < want.most + want.grabs;
}
