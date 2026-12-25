import { notYetArrived } from './arrival';
import type { BondIssue } from './banks';
import { BOARD, PLAYER } from './control';
import { notorietyPremium } from './darkArts';
import { isBritain, isGermany, isJapan } from './era';
import { coin } from './money';
import { BARON_TRAITS } from './traits';
import { bankOffers, bondTerms, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import type { Baron } from './types';

// Money for a road the banking houses will not touch. A baron who deals in
// money, a Drew or a Forbes, may lend it himself, costly, short and on his own
// terms; and failing everyone, there is always the Street, where a road can
// borrow on its notes at a rate that would shame a pawnbroker, for two years,
// with the principal due in a lump.

export const STREET = 'street';
const BARON = 'baron:';
export const baronLender = (id: string) => `${BARON}${id}`;
export const isBaronLoan = (bank: string) => bank.startsWith(BARON);

export interface PrivateOffer {
  /** The lender's id as it goes on the books: 'street', or 'baron:<id>'. */
  lender: string;
  name: string;
  blurb: string;
  rate: number;
  /** Kept back from the money lent. */
  commission: number;
  /** Years until the principal falls due in one sum. */
  term: number;
  /** The most this lender will put up. */
  max: number;
}

const money = (n: number) => `${coin(n)}`;
const round = (r: number) => Math.round(r * 10000) / 10000;

/** Barons who lend money: those with a banker's or a speculator's turn. */
function lendsMoney(b: Baron): boolean {
  const t = BARON_TRAITS[b.id] ?? [];
  return t.includes('banker') || t.includes('speculator');
}

function active(state: RailGameState, b: Baron): boolean {
  if (state.playingAs === b.id) return false;
  if (notYetArrived(b, state.year, state.month)) return false;
  if (b.leaves && (state.year > b.leaves || (state.year === b.leaves && state.month > (b.leavesMonth ?? 8)))) return false;
  return true;
}

/** How the road's earnings cover its interest: 0 for none, 1 for comfortable. */
function cover(state: RailGameState, railroad: string, amount: number, rate: number): number {
  const c = state.companies[railroad]!;
  const t = trailing(c.results);
  const op = t.gross - t.expenses;
  const due = c.bondInterest + amount * rate;
  if (op <= 0) return 0;
  return Math.min(1, op / Math.max(1, due) / 1.5);
}

/** Owed already on the Street, or to one baron. */
const owedTo = (state: RailGameState, railroad: string, lender: string) =>
  (state.companies[railroad]?.issues ?? []).filter((i) => i.bank === lender).reduce((s, i) => s + i.amount, 0);

/** Whether any banking house would take this issue. */
export function housesWill(state: RailGameState, railroad: string, amount: number): boolean {
  const c = state.companies[railroad];
  if (!c) return false;
  return c.controller === PLAYER ? bankOffers(state, railroad, amount).some((o) => o.offer) : !!bondTerms(state, railroad, amount);
}

/** What the Street would lend your road when no house will, and on what terms. */
export function streetOffer(state: RailGameState, railroad: string, amount: number): PrivateOffer | null {
  const c = state.companies[railroad];
  if (!c || c.receivership > 0 || amount <= 0) return null;
  const mania = isBritain(state.scenarioId);
  // What a road can pledge: a quarter of what its line cost, or a sixth of what the market thinks it worth.
  const pledge = Math.max(c.invested * 0.25, c.price * c.shares / 6);
  const max = Math.max(mania ? 25_000 : isJapan(state.scenarioId) ? 50_000 : 100_000, Math.round(pledge / 10_000) * 10_000) - owedTo(state, railroad, STREET);
  if (max <= 0) return null;
  const k = cover(state, railroad, amount, 0.14);
  const rate = round(0.12 + 0.05 * (1 - k) + (c.controller === PLAYER ? notorietyPremium(state) : 0));
  return {
    lender: STREET,
    name: isJapan(state.scenarioId) ? 'Moneylenders of Kuramae' : isGermany(state.scenarioId) ? 'Note brokers on the Exchange' : mania ? 'The bill brokers of Lombard Street' : 'Money-lenders on the Street',
    blurb: mania
      ? 'They discount anything, at a price. Two years, the whole sum due at the end, and an eighth of it kept back for their trouble.'
      : 'Shavers and note brokers who lend when no bank will. Two years, the whole sum due at the end, and an eighth of it kept back for their trouble.',
    rate, commission: 0.12, term: 2, max,
  };
}

/** Barons who would lend the road this sum themselves, costly and short, when no house will. */
export function baronOffers(state: RailGameState, railroad: string, amount: number): PrivateOffer[] {
  const c = state.companies[railroad];
  if (!c || c.receivership > 0 || amount <= 0) return [];
  const { scenario } = worldOf(state);
  const out: PrivateOffer[] = [];
  for (const b of scenario.barons) {
    if (!lendsMoney(b) || !active(state, b)) continue;
    const cash = state.baronCash[b.id] ?? 0;
    // He lends no more than a fifth of what he has, and to no road twice over.
    const max = Math.floor((cash * 0.2) / 10_000) * 10_000 - owedTo(state, railroad, baronLender(b.id));
    if (max < amount) continue;
    const k = cover(state, railroad, amount, 0.1);
    // A road with no earnings at all is past saving, even for him.
    if (k <= 0.1) continue;
    const plunger = (BARON_TRAITS[b.id] ?? []).includes('speculator');
    const rate = round(0.085 + 0.03 * (1 - k) + (plunger ? 0.015 : 0) + (c.controller === PLAYER ? notorietyPremium(state) / 2 : 0));
    out.push({
      lender: baronLender(b.id), name: b.name,
      blurb: plunger ? 'Lends on his own account and watches the stock while he does. Five years, the whole sum due at the end.' : 'Lends on his own account, to a road he thinks will pay. Five years, the whole sum due at the end, and he will renew it if it does.',
      rate, commission: 0.03, term: 5, max,
    });
  }
  return out.sort((a, b) => a.rate - b.rate);
}

/** Every private lender's terms for your road, when no house will lend. */
export function privateOffers(state: RailGameState, railroad: string, amount: number): PrivateOffer[] {
  if (housesWill(state, railroad, amount)) return [];
  const s = streetOffer(state, railroad, amount);
  return [...baronOffers(state, railroad, amount), ...(s ? [s] : [])];
}

/** Why you cannot borrow this sum from this lender. `asked` is the issue the houses turned down, when the lender goes to less. */
export function privateLoanProblem(state: RailGameState, railroad: string, lender: string, amount: number, asked = amount): string | null {
  if (state.finished) return 'The game is over.';
  if (amount <= 0 || amount > asked) return 'Choose a sum.';
  const offer = privateOffers(state, railroad, asked).find((o) => o.lender === lender);
  if (!offer) return housesWill(state, railroad, asked) ? 'The banking houses will take this issue, so sell bonds through them.' : 'That lender will not put up the money.';
  if (amount > offer.max) return `${offer.name} will lend ${money(offer.max)} at most.`;
  return null;
}

/** Borrow from a private lender. Mutates the state; the caller checks the terms first. */
export function borrowPrivately(state: RailGameState, railroad: string, offer: PrivateOffer, amount: number, news: RailNews[]): void {
  const c = state.companies[railroad]!;
  const net = Math.round(amount * (1 - offer.commission));
  c.treasury += net;
  c.bonds += amount;
  c.bondInterest += amount * offer.rate;
  (c.issues ??= []).push({ bank: offer.lender, lender: offer.name, amount, rate: offer.rate, year: state.year + offer.term, month: state.month, sinking: 0 });
  if (isBaronLoan(offer.lender)) {
    const id = offer.lender.slice(BARON.length);
    state.baronCash[id] = (state.baronCash[id] ?? 0) - net;
  }
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({
    kind: 'finance', railroad,
    text: offer.lender === STREET
      ? `No bank will touch the ${short}, so it borrows ${money(amount)} on the Street at ${(offer.rate * 100).toFixed(1)}%, due in a lump in ${offer.term} years. The brokers keep ${money(amount - net)}.`
      : `${offer.name} lends the ${short} ${money(amount)} on his own account at ${(offer.rate * 100).toFixed(1)}%, due in ${offer.term} years, when the banks would not.`,
  });
}

/** The name a private lender goes by in a road's ledger. */
export function lenderName(issue: BondIssue): string | undefined {
  return issue.lender;
}

/**
 * A month of private lending: the barons are paid their interest, and a loan of
 * theirs that falls due is renewed if the road still earns, or paid back.
 * Runs before the bond ledger's own month. Mutates the state.
 */
export function lendersMonth(state: RailGameState, news: RailNews[]): void {
  const { scenario, network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    for (const issue of c.issues ?? []) {
      if (!isBaronLoan(issue.bank) || issue.amount <= 0) continue;
      const who = issue.bank.slice(BARON.length);
      state.baronCash[who] = (state.baronCash[who] ?? 0) + (issue.amount * issue.rate) / 12;
      if (state.year !== issue.year || state.month !== issue.month) continue;
      const b = scenario.barons.find((x) => x.id === who);
      const short = network.railroads.get(id)?.short ?? id;
      if (b && active(state, b) && c.receivership === 0 && cover(state, id, 0, issue.rate) > 0.4) {
        issue.year += 3;
        news.push({ kind: 'finance', railroad: id, text: `${b.name} renews his loan of ${money(issue.amount)} to the ${short} for three years more.` });
        continue;
      }
      // Paid back from the treasury, as bonds falling due are; the money goes to him.
      state.baronCash[who] = (state.baronCash[who] ?? 0) + Math.min(issue.amount, c.bonds);
    }
  }
}

/** Rival roads the banks turn away go to a lending baron. Mutates the state. Returns whether one lent. */
export function baronRescue(state: RailGameState, railroad: string, amount: number, news: RailNews[]): boolean {
  const c = state.companies[railroad];
  if (!c || c.controller === PLAYER || c.controller === BOARD && amount > 2_000_000) return false;
  const offer = baronOffers(state, railroad, amount)[0];
  if (!offer) return false;
  borrowPrivately(state, railroad, offer, amount, news);
  return true;
}
