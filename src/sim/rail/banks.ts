import { bondOffer, type BondOffer } from './building';

// The banking houses that will underwrite a railroad's bonds. Each has its
// own buyers, so each prices the same issue differently: what it charges for
// selling the bonds, how long they run, whether it insists on a sinking fund,
// and how much earnings it wants to see behind the interest.

export interface Bank {
  id: string;
  name: string;
  city: string;
  blurb: string;
  /** Added to the market rate (negative is cheaper money). */
  rate: number;
  /** How much cover it wants against the market's usual: above 1 is stricter. */
  cover: number;
  /** Share of the issue the house keeps for selling it. */
  commission: number;
  /** Years until the principal falls due. */
  term: number;
  /** Share of the principal the road must retire each year. */
  sinking: number;
  /** Whether it will sell bonds secured on track not yet laid, and at what change in rate. */
  construction: false | number;
  /** First and last months it is in business, as year × 12 + month. */
  from?: number;
  until?: number;
}

const ym = (year: number, month: number) => year * 12 + month;

export const BANKS: Bank[] = [
  {
    id: 'drexel', name: 'Drexel & Co.', city: 'Philadelphia',
    blurb: 'Old Philadelphia money. Cheap and careful: it wants solid earnings and a sinking fund.',
    rate: -0.005, cover: 1.25, commission: 0.015, term: 20, sinking: 0.01, construction: false,
  },
  {
    id: 'brown', name: 'Brown Brothers & Co.', city: 'New York and London',
    blurb: 'Sells sterling bonds to London investors. The cheapest money there is, but only for the strongest roads.',
    rate: -0.01, cover: 1.45, commission: 0.03, term: 30, sinking: 0, construction: false,
  },
  {
    id: 'kuhn', name: 'Kuhn, Loeb & Co.', city: 'New York',
    blurb: 'Patient German savers who like a long bond and a little sinking fund.',
    rate: -0.0025, cover: 1.1, commission: 0.025, term: 25, sinking: 0.005, construction: false,
    from: ym(1867, 2),
  },
  {
    id: 'fisk', name: 'Fisk & Hatch', city: 'New York',
    blurb: 'Government bond dealers turned railroad bankers. Ordinary terms on fifteen-year bonds.',
    rate: 0, cover: 1, commission: 0.02, term: 15, sinking: 0, construction: 0,
  },
  {
    id: 'cooke', name: 'Jay Cooke & Co.', city: 'Philadelphia',
    blurb: 'Sells bonds to small savers by newspaper advertisement. Dear to deal with, but it loves a line under construction.',
    rate: 0.005, cover: 1, commission: 0.05, term: 30, sinking: 0, construction: -0.01,
    until: ym(1873, 8),
  },
  {
    id: 'winslow', name: 'Winslow, Lanier & Co.', city: 'New York',
    blurb: 'Bankers to western roads. It will lend on thin earnings, at a price, and wants its money back in ten years.',
    rate: 0.01, cover: 0.7, commission: 0.025, term: 10, sinking: 0.02, construction: 0.005,
  },
];

export function bankById(id: string): Bank | undefined {
  return BANKS.find((b) => b.id === id);
}

export function bankOpen(bank: Bank, year: number, month: number): boolean {
  const now = ym(year, month);
  return (bank.from === undefined || now >= bank.from) && (bank.until === undefined || now <= bank.until);
}

export interface BankOffer extends BondOffer {
  bank: string;
  commission: number;
  term: number;
  sinking: number;
}

export type BondInputs = Parameters<typeof bondOffer>[0];

/** What one house would offer for this issue, or null if it won't take it. */
export function bankOffer(bank: Bank, inputs: BondInputs, year: number, month: number): BankOffer | null {
  if (!bankOpen(bank, year, month)) return null;
  // A stricter house sees less cover behind the same earnings.
  const offer = bondOffer({ ...inputs, operatingIncome: inputs.operatingIncome / bank.cover, bondInterest: inputs.bondInterest });
  if (!offer) return null;
  if (offer.security === 'construction' && bank.construction === false) return null;
  const rate = offer.rate + (offer.security === 'construction' ? (bank.construction as number) : bank.rate);
  return { ...offer, rate: Math.round(rate * 10000) / 10000, bank: bank.id, commission: bank.commission, term: bank.term, sinking: bank.sinking };
}

/** A bond issue on the books, with the house that sold it and when it falls due. */
export interface BondIssue {
  bank: string;
  amount: number;
  rate: number;
  /** Year and month the principal falls due. */
  year: number;
  month: number;
  sinking: number;
}
