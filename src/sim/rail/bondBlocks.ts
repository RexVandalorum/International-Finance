import type { Rng } from '../rng';
import { assigneesHold, assigneesSold } from './bankBooks';
import { housesHere } from './bankHouses';
import { BANKS, bankById, type Bank } from './banks';
import { isDirectorLoan } from './directorLoans';
import { marketOf } from './era';
import { coin } from './money';
import { bankDoing, worldOf, type RailGameState, type RailNews } from './railGame';
import { baronActive } from './rivals';
import { BOND_LOT, bondQuote, bondsAvailable, interestCover } from './wrecking';

// Blocks of railroad bonds a banking house puts out to the wider market.
// A house that underwrote an issue does not always sell it all to its own
// customers: some is left on its shelves, and when money tightens, or the
// road's earnings start to look thin, or the house itself fails and its
// assignees must raise what they can, the bonds go out to the Street in a
// block at a discount. Anyone with the cash can take them, in parcels or
// the whole of it, until the house withdraws the offer: you, or a rival
// baron who gets to the house's counter first.
//
// It is a banker's offering, sold at the house's own counter at a price it
// names, not dealt on the Exchange, where bonds already in the public's hands
// change owners at whatever the last bid was. When the house has failed, the
// sale is made by its assignees for the creditors.
//
// An offer stays open three to six months. Whatever the house has not sold
// by then it lets go to the brokers, and the bonds are quoted on the Exchange
// from then on, with a line of their own among the corporate bonds.

export interface BondBlock {
  id: number;
  railroad: string;
  /** The house selling, by name. */
  seller: string;
  /** Face value still on offer. */
  face: number;
  /** Asked, as a share of the face. */
  price: number;
  /** Months left before the house withdraws it. */
  months: number;
  /** Why the house is selling, for the offer's note. */
  why: string;
  /** The house has failed and its assignees are selling for the creditors. */
  assignees?: boolean;
}

/** What to call the offer: a banker's offering, or a sale by a failed house's assignees. */
export function blockLabel(block: Pick<BondBlock, 'assignees'>): string {
  return block.assignees ? "Assignees' sale" : "Banker's offering";
}

/** The chance a month that a house offloads some of a bonded road's paper, in ordinary times. */
export const BLOCK_CHANCE = 0.008;
/** No more blocks than this on offer at once. */
export const MAX_BLOCKS = 4;
/** The fewest and most months a house keeps an offer open. */
export const OFFER_MONTHS = [3, 6] as const;
/** Month-end prices kept for a listed road's bonds: two years and the month. */
const HISTORY = 25;
/** The least bonded debt a road needs before a house bothers with a block of it. */
export const MIN_BONDS = 250_000;
/** The smallest block a house puts out. */
export const MIN_BLOCK = 50_000;
/** The chance a month that some rival baron takes a parcel of a block that has been on offer a month, before his temper and the discount. */
export const RIVAL_TAKE = 0.25;
/** A baron puts no more than this share of his ready money into one parcel. */
export const RIVAL_PURSE = 0.2;

const money = (x: number) => `${coin(Math.abs(x))}`;
const lot = (x: number) => Math.floor(x / BOND_LOT) * BOND_LOT;
const half = (x: number) => Math.round(x * 200) / 200;
const ym = (year: number, month: number) => year * 12 + month;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

/** Take a parcel off a block, dropping the block when too little is left to sell. */
function draw(state: RailGameState, block: BondBlock, face: number): void {
  block.face -= face;
  if (block.face < BOND_LOT) state.bondBlocks = state.bondBlocks!.filter((b) => b.id !== block.id);
}

export function bondBlocks(state: Pick<RailGameState, 'bondBlocks'>): BondBlock[] {
  return state.bondBlocks ?? [];
}

/** The road's bonds a house could still put out, beyond what is on offer already. */
function unoffered(state: RailGameState, id: string): number {
  const offered = bondBlocks(state).filter((b) => b.railroad === id).reduce((s, b) => s + b.face, 0);
  return lot(Math.max(0, bondsAvailable(state, id) - offered));
}

/** What a parcel of the block costs. The house sells direct, so there is no broker's commission. */
export function blockCost(block: BondBlock, face: number): number {
  return Math.round(face * block.price);
}

/** The most of the block you could take: no more than is on offer, nor than is still in other hands. */
export function blockMax(state: RailGameState, block: BondBlock): number {
  return lot(Math.min(block.face, bondsAvailable(state, block.railroad)));
}

export function blockProblem(state: RailGameState, blockId: number, face: number): string | null {
  if (state.finished) return 'The game is over.';
  const block = bondBlocks(state).find((b) => b.id === blockId);
  if (!block) return 'The house has withdrawn the offer.';
  const c = state.companies[block.railroad];
  if (!c || c.bonds <= 0) return 'The bonds are no longer out.';
  if (!(face >= BOND_LOT) || face % BOND_LOT) return `The house sells in parcels of ${money(BOND_LOT)}.`;
  if (face > blockMax(state, block)) return `Only ${money(blockMax(state, block))} of the block is left.`;
  if (blockCost(block, face) > state.cash) return 'You do not have the cash.';
  return null;
}

/** Take a parcel of a block. Mutates the state; the caller checks blockProblem first. */
export function buyBlock(state: RailGameState, blockId: number, face: number, news: RailNews[]): void {
  const block = state.bondBlocks!.find((b) => b.id === blockId)!;
  const id = block.railroad;
  const cost = blockCost(block, face);
  const held = (state.bondsHeld ??= {})[id] ?? { face: 0, cost: 0 };
  state.cash -= cost;
  state.bondsHeld[id] = { face: held.face + face, cost: held.cost + cost, of: state.companies[id]!.bonds };
  draw(state, block, face);
  news.push({ kind: 'finance', railroad: id, text: `You take ${money(face)} of ${short(state, id)} bonds from ${block.seller} at ${Math.round(block.price * 100)} for ${money(cost)}.` });
}

/**
 * The rival barons go to the houses' counters too. A block that has been on
 * offer a month may be taken, in part or whole, by a baron with the cash: the
 * bolder ones more readily, the deeper the discount the likelier, and a road
 * in receivership draws only the bold, who mean to sit on its committee.
 * Mutates the state.
 */
export function rivalsTakeBlocks(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { scenario } = worldOf(state);
  const barons = scenario.barons.filter((b) => !b.firm && baronActive(state, b));
  if (!barons.length) return;
  for (const block of [...bondBlocks(state)]) {
    const c = state.companies[block.railroad];
    if (!c) continue;
    const street = bondQuote(state, block.railroad);
    const discount = street > 0 ? 1 - block.price / street : 0;
    const start = Math.floor(rng.next() * barons.length);
    for (let k = 0; k < barons.length; k++) {
      const b = barons[(start + k) % barons.length]!;
      const nerve = b.aims?.aggression ?? 0.5;
      const chance = RIVAL_TAKE * (0.5 + nerve) * (discount >= 0.06 ? 1.5 : 1) * (c.receivership > 0 ? nerve : 1);
      if (!rng.chance(chance)) continue;
      const cash = state.baronCash[b.id] ?? 0;
      const face = Math.min(blockMax(state, block), lot((cash * RIVAL_PURSE) / Math.max(0.01, block.price)), lot(block.face * (0.4 + 0.6 * rng.next())));
      if (face < BOND_LOT) continue;
      const cost = blockCost(block, face);
      state.baronCash[b.id] = cash - cost;
      const held = ((state.baronBonds ??= {})[b.id] ??= {});
      const was = held[block.railroad] ?? { face: 0, cost: 0 };
      held[block.railroad] = { face: was.face + face, cost: was.cost + cost, of: c.bonds };
      const all = face >= block.face;
      draw(state, block, face);
      news.push({
        // Routine buying of bonds is not counted among his moves.
        kind: 'finance', railroad: block.railroad, barons: [],
        text: `${b.name} takes ${all ? 'the whole of the' : `${money(face)} of the`} ${short(state, block.railroad)} bonds ${block.seller} was offering, at ${Math.round(block.price * 100)}.`,
      });
      break;
    }
  }
}

/** The houses lending in this scenario's market. */
function houses(state: RailGameState): Bank[] {
  const market = marketOf(state.scenarioId);
  return BANKS.filter((b) => (b.scenario ?? 'trunk-lines-1865') === market);
}

/** A failed house with the road's bonds still on its books: by those books where the houses keep them, and otherwise one that went last month. */
function failedHolder(state: RailGameState, id: string): { name: string; face?: number } | undefined {
  if (housesHere(state)) return assigneesHold(state, id);
  const now = ym(state.year, state.month);
  const c = state.companies[id]!;
  return (c.issues ?? [])
    .filter((i) => !isDirectorLoan(i) && !i.lender)
    .map((i) => bankById(i.bank))
    .find((b): b is Bank => !!b && b.until !== undefined && now === b.until + 1);
}

/** The house that would sell: one that underwrote the road's bonds if it can, else any house in the market that is open. */
function seller(state: RailGameState, rng: Rng, id: string): Bank | undefined {
  const c = state.companies[id]!;
  const underwrote = (c.issues ?? [])
    .filter((i) => !isDirectorLoan(i) && !i.lender)
    .map((i) => bankById(i.bank))
    .filter((b): b is Bank => !!b && bankDoing(state, b));
  if (underwrote.length) return rng.pick(underwrote);
  const open = houses(state).filter((b) => bankDoing(state, b));
  return open.length ? rng.pick(open) : undefined;
}

// ─── Bonds quoted on the Exchange ─────────────────────────────────

/** Roads whose bonds have a line on the Exchange, in the order they were listed. */
export function listedRoadBonds(state: Pick<RailGameState, 'listedBonds' | 'companies'>): string[] {
  return (state.listedBonds ?? []).filter((id) => (state.companies[id]?.bonds ?? 0) > 0);
}

/** What the road's bonds pay on their face in a year. */
export function roadCoupon(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c && c.bonds > 0 ? c.bondInterest / c.bonds : 0;
}

/** The bonds' name on the Exchange, after the coupon, as the Street wrote it: Hudson River 7s. */
export function roadBondName(state: RailGameState, id: string): string {
  const pct = Math.round(roadCoupon(state, id) * 200) / 2;
  const whole = Math.floor(pct);
  return `${short(state, id)} ${whole}${pct > whole ? '½' : ''}s`;
}

/** Month-end prices of a listed road's bonds, as a share of the face. */
export function roadBondHistory(state: Pick<RailGameState, 'bondHistory'>, id: string): number[] {
  return state.bondHistory?.[id] ?? [];
}

/** The house lets the rest of a lapsed block go to the brokers, and the road's bonds take a line on the Exchange. */
function listOnExchange(state: RailGameState, block: BondBlock, news: RailNews[]): void {
  const id = block.railroad;
  const listed = (state.listedBonds ??= []);
  if (listed.includes(id)) {
    news.push({ kind: 'finance', railroad: id, text: `${block.seller} lets the last ${money(block.face)} of its ${short(state, id)} bonds go to the brokers.` });
    return;
  }
  listed.push(id);
  (state.bondHistory ??= {})[id] = [bondQuote(state, id)];
  news.push({ kind: 'finance', railroad: id, text: `${block.seller} lets the last ${money(block.face)} of its ${short(state, id)} bonds go to the brokers, and the ${roadBondName(state, id)} are quoted on the Exchange from today.` });
}

/** The month-end price of every listed road's bonds, and lines dropped for roads whose bonds are all paid off. */
function recordListed(state: RailGameState): void {
  if (!state.listedBonds?.length) return;
  state.listedBonds = state.listedBonds.filter((id) => (state.companies[id]?.bonds ?? 0) > 0);
  const history = (state.bondHistory ??= {});
  for (const id of Object.keys(history)) if (!state.listedBonds.includes(id)) delete history[id];
  for (const id of state.listedBonds) history[id] = [...(history[id] ?? []), bondQuote(state, id)].slice(-HISTORY);
}

/** Offers lapse, and houses put out new blocks. Mutates the state. */
export function bondBlocksMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  if (state.finished) return;
  recordListed(state);
  const live = (b: BondBlock) => (state.companies[b.railroad]?.bonds ?? 0) > 0 && blockMax(state, b) >= BOND_LOT;
  const aged = bondBlocks(state).map((b) => ({ ...b, months: b.months - 1 }));
  // What a house has not sold when its offer runs out goes to the brokers.
  for (const b of aged) if (b.months <= 0 && live(b)) listOnExchange(state, b, news);
  state.bondBlocks = aged.filter((b) => b.months > 0 && live(b));
  // The barons see only what has been on offer a month: the Gazette's readers hear of a block first.
  rivalsTakeBlocks(state, rng, news);
  const ids = Object.keys(state.companies).filter((id) => (state.companies[id]!.bonds ?? 0) >= MIN_BONDS).sort();
  for (const id of ids) {
    if (state.bondBlocks.length >= MAX_BLOCKS) break;
    if (state.bondBlocks.some((b) => b.railroad === id)) continue;
    const c = state.companies[id]!;
    const failed = failedHolder(state, id);
    const cover = interestCover(c);
    const weak = cover < 1.2;
    const crunch = state.creditCrunch > 0;
    let chance = BLOCK_CHANCE * (crunch ? 3 : 1) * (weak ? 2 : 1) * (c.receivership > 0 ? 2 : 1);
    if (failed) chance = 1;
    if (!rng.chance(chance)) continue;
    const house = failed ?? seller(state, rng, id);
    if (!house) continue;
    const r = rng.next();
    const face = Math.min(unoffered(state, id), lot(failed?.face ?? c.bonds * (failed ? 0.15 + 0.15 * r : 0.04 + 0.12 * r)));
    if (failed) assigneesSold(state, id);
    if (face < MIN_BLOCK) continue;
    const discount = (failed ? 0.12 : crunch ? 0.06 : 0.03) + 0.05 * rng.next() + (c.receivership > 0 ? 0.05 : 0);
    const price = Math.max(0.1, half(bondQuote(state, id) * (1 - discount)));
    const why = failed
      ? `The assignees of ${house.name}, which has closed its doors, must turn its paper into cash.`
      : crunch
        ? `${house.name} is pressed for cash in the tight money market.`
        : c.receivership > 0
          ? `${house.name} wants the bonds of a road in receivership off its books.`
          : weak
            ? `${house.name} has doubts about the road's earnings and wants the bonds off its books.`
            : `${house.name} has more of the road's bonds than its own customers will take.`;
    const block: BondBlock = { id: (state.bondBlockSeq = (state.bondBlockSeq ?? 0) + 1), railroad: id, seller: house.name, face, price, months: OFFER_MONTHS[0] + Math.floor(rng.next() * (OFFER_MONTHS[1] - OFFER_MONTHS[0] + 1)), why, ...(failed ? { assignees: true } : {}) };
    state.bondBlocks.push(block);
    news.push({
      kind: 'finance', railroad: id,
      text: `${house.name} offers ${money(face)} of ${short(state, id)} bonds to the market at ${Math.round(price * 100)}, against ${Math.round(bondQuote(state, id) * 100)} on the Street. ${why}`,
    });
  }
}
