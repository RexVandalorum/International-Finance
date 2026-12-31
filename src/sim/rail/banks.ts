import { bondOffer, type BondOffer } from './building';
import { eraOf, nationOf, type Nation } from './era';
import { WORLD_BANKS } from './worldMaps/banking';

// The banking houses that will underwrite a railroad's bonds. Each has its
// own buyers, so each prices the same issue differently: what it charges for
// selling the bonds, how long they run, whether it insists on a sinking fund,
// and how much earnings it wants to see behind the interest.

export interface Bank {
  /** The scenario whose market the house lends in; the trunk line wars when missing. */
  scenario?: string;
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
const MANIA = 'railway-mania-1844';
const INDIANA = 'indiana-1840';
const NYC = 'ny-central-1853';
const DE = 'germany-1844';
const JP = 'japan-1881';

export const BANKS: Bank[] = [
  {
    id: 'drexel', name: 'Drexel & Co.', city: 'Philadelphia',
    blurb: 'Old Philadelphia money. Cheap and careful, it wants solid earnings and a sinking fund.',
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
    blurb: 'Sells bonds to small savers by newspaper advertisement. Costly to deal with, but it loves a line under construction.',
    rate: 0.005, cover: 1, commission: 0.05, term: 30, sinking: 0, construction: -0.01,
    until: ym(1873, 8),
  },
  {
    id: 'winslow', name: 'Winslow, Lanier & Co.', city: 'New York',
    blurb: 'Bankers to western roads. It will lend on thin earnings, at a price, and wants its money back in ten years.',
    rate: 0.01, cover: 0.7, commission: 0.025, term: 10, sinking: 0.02, construction: 0.005,
  },
  // The City, in the years of the Mania. Money is cheap there in 1844: the Bank rate is two and a half.
  {
    scenario: MANIA, id: 'glyn-mills', name: 'Glyn, Halifax, Mills & Co.', city: 'Lombard Street',
    blurb: 'The railway bankers. Half the companies in England keep their accounts here, and Mr. Glyn lends to them on debentures for a few years at a time.',
    rate: -0.02, cover: 1.2, commission: 0.015, term: 7, sinking: 0, construction: false,
  },
  {
    scenario: MANIA, id: 'barings', name: 'Baring Brothers & Co.', city: 'Bishopsgate',
    blurb: 'Bankers to governments, who place a long loan with the trustees and widows of England. Only for the soundest lines.',
    rate: -0.025, cover: 1.45, commission: 0.03, term: 20, sinking: 0, construction: false,
  },
  {
    scenario: MANIA, id: 'rothschild', name: 'N. M. Rothschild & Sons', city: 'New Court',
    blurb: 'Baron Lionel de Rothschild\'s house. It finances the French Nord and prefers its English railways well established.',
    rate: -0.0225, cover: 1.35, commission: 0.025, term: 15, sinking: 0.005, construction: false,
  },
  {
    scenario: MANIA, id: 'london-westminster', name: 'London and Westminster Bank', city: 'Lothbury',
    blurb: 'The first joint-stock bank in London, and glad of a railway account. Ordinary terms on ten-year bonds, and it will lend on track being laid.',
    rate: -0.015, cover: 1, commission: 0.02, term: 10, sinking: 0.01, construction: 0.005,
  },
  {
    scenario: MANIA, id: 'overend', name: 'Overend, Gurney & Co.', city: 'Lombard Street',
    blurb: 'The bankers\' bank, who discount bills for every house in the City. They will lend on almost anything for a short time, at a price.',
    rate: -0.01, cover: 0.75, commission: 0.02, term: 5, sinking: 0.02, construction: 0,
  },
  {
    scenario: MANIA, id: 'royal-liverpool', name: 'Royal Bank of Liverpool', city: 'Liverpool',
    blurb: 'A joint-stock bank in the thick of the Liverpool share market. It lends freely to lines under construction, and has lent a great deal.',
    rate: -0.005, cover: 0.8, commission: 0.03, term: 10, sinking: 0, construction: -0.005,
    until: ym(1847, 9),
  },
  // Indiana and the West, 1840 to 1869. After the state's default no one in Europe will lend to a Hoosier, and the money is costly.
  {
    scenario: INDIANA, id: 'state-bank-indiana', name: 'State Bank of Indiana', city: 'Indianapolis',
    blurb: 'Hugh McCulloch\'s sound state bank, with branches in every town of size. It lends on a road that is earning, for a few years at a time, and on nothing else.',
    rate: 0, cover: 1.2, commission: 0.01, term: 5, sinking: 0.04, construction: false,
    until: ym(1857, 1),
  },
  {
    scenario: INDIANA, id: 'bank-of-indiana', name: 'Bank of the State of Indiana', city: 'Indianapolis',
    blurb: 'The old State Bank\'s successor under the free-banking constitution, still Mr. McCulloch\'s, and still careful.',
    rate: 0, cover: 1.15, commission: 0.012, term: 6, sinking: 0.03, construction: false,
    from: ym(1857, 1),
  },
  {
    scenario: INDIANA, id: 'ohio-life', name: 'Ohio Life Insurance & Trust Co.', city: 'Cincinnati',
    blurb: 'The great Western money house, with an office in Wall Street. It buys the bonds of any road it can see from Cincinnati, finished or not.',
    rate: 0.01, cover: 0.85, commission: 0.025, term: 15, sinking: 0, construction: 0,
    until: ym(1857, 7),
  },
  {
    scenario: INDIANA, id: 'in-winslow', name: 'Winslow, Lanier & Co.', city: 'New York',
    blurb: 'Mr. Lanier of Madison\'s house in Wall Street, which sells Western railroad bonds to Eastern and German buyers who have never seen the West.',
    rate: 0.01, cover: 0.75, commission: 0.03, term: 20, sinking: 0.01, construction: 0.01,
    from: ym(1849, 1),
  },
  {
    scenario: INDIANA, id: 'in-corning', name: 'Erastus Corning & Co.', city: 'Albany',
    blurb: 'The iron merchant of the New York Central, who takes his pay for rails in a road\'s bonds and sells them on.',
    rate: 0.015, cover: 0.9, commission: 0.035, term: 15, sinking: 0, construction: 0.01,
    from: ym(1846, 1),
  },
  {
    scenario: INDIANA, id: 'in-drexel', name: 'Drexel & Co.', city: 'Philadelphia',
    blurb: 'Old Philadelphia money, which buys only the bonds of the Pennsylvania\'s friends and the soundest Western roads.',
    rate: 0, cover: 1.35, commission: 0.02, term: 20, sinking: 0.01, construction: false,
    from: ym(1852, 1),
  },
  {
    scenario: INDIANA, id: 'in-brown', name: 'Brown Brothers & Co.', city: 'New York and London',
    blurb: 'Sells sterling bonds in London, once London will touch an American railroad again. Only for the strongest.',
    rate: -0.005, cover: 1.5, commission: 0.03, term: 30, sinking: 0, construction: false,
    from: ym(1853, 1),
  },
  // Wall Street and State Street, in the years of the Central. Money is easy in 1853 and very costly after the panic of 1857.
  {
    scenario: NYC, id: 'ny53-brown', name: 'Brown Brothers & Co.', city: 'Wall Street and Liverpool',
    blurb: 'The cotton bankers, with a Liverpool house that sells American railroad bonds to English investors. Cheap money, for the strongest roads only.',
    rate: -0.01, cover: 1.45, commission: 0.03, term: 30, sinking: 0, construction: false,
  },
  {
    scenario: NYC, id: 'ny53-peabody', name: 'George Peabody & Co.', city: 'London',
    blurb: 'An American banker in London, who has persuaded the English to trust American states again. He wants a sinking fund, and his young partner Junius Morgan reads every report.',
    rate: -0.0075, cover: 1.3, commission: 0.025, term: 20, sinking: 0.01, construction: false,
  },
  {
    scenario: NYC, id: 'ny53-duncan', name: 'Duncan, Sherman & Co.', city: 'New York',
    blurb: 'The bankers of the Illinois Central and half the western roads. Ordinary terms on fifteen-year bonds, and a hand with a road still building.',
    rate: 0, cover: 1, commission: 0.025, term: 15, sinking: 0, construction: 0.005,
  },
  {
    scenario: NYC, id: 'ny53-winslow', name: 'Winslow, Lanier & Co.', city: 'New York',
    blurb: 'James Lanier\'s house, which sells the bonds of the Ohio and Indiana roads. It will lend on thin earnings, at a price, and wants its money back in ten years.',
    rate: 0.01, cover: 0.7, commission: 0.025, term: 10, sinking: 0.02, construction: 0.005,
  },
  {
    scenario: NYC, id: 'ny53-ohio-life', name: 'Ohio Life Insurance and Trust Co.', city: 'Wall Street',
    blurb: 'A Cincinnati company with a New York office that pays the highest interest on deposits in the city and lends them out on railroad bonds. Easy to deal with. Too easy, say the old houses.',
    rate: 0.0075, cover: 0.65, commission: 0.02, term: 10, sinking: 0, construction: -0.005,
    until: ym(1857, 7),
  },
  {
    scenario: NYC, id: 'ny53-cooke', name: 'Jay Cooke & Co.', city: 'Philadelphia',
    blurb: 'The man who sells the war loans to every farmer in the North by advertisement. Costly to deal with, but it loves a line under construction.',
    rate: 0.005, cover: 1, commission: 0.05, term: 30, sinking: 0, construction: -0.01,
    from: ym(1861, 1),
  },
  // Tokyo and Osaka. Money costs nine or ten percent, and nobody has bought a railroad bond before the companies of the late eighties sell them.
  {
    scenario: JP, id: 'jp-fifteenth-bank', name: 'Fifteenth National Bank', city: 'Tokyo',
    blurb: 'The nobility\'s own. It has more money than any bank in Japan and wants to hear that nothing can go wrong. It put its lords into the Nippon Railway and has slept well since.',
    rate: 0.005, cover: 1.4, commission: 0.015, term: 20, sinking: 0.01, construction: false,
  },
  {
    scenario: JP, id: 'jp-first', name: 'First National Bank', city: 'Tokyo',
    blurb: 'Mr. Shibusawa reads every prospectus himself and asks what it will do for the country. Ordinary terms, and good advice whether you want it or not.',
    rate: 0.01, cover: 1.1, commission: 0.02, term: 15, sinking: 0.01, construction: 0.005,
  },
  {
    scenario: JP, id: 'jp-mitsui', name: 'Mitsui Bank', city: 'Tokyo',
    blurb: 'Two centuries a draper\'s, then the shogun\'s banker, then the Emperor\'s. The cheapest money in Japan, for a road that hardly needs it.',
    rate: 0.0025, cover: 1.55, commission: 0.02, term: 20, sinking: 0.005, construction: false,
  },
  {
    scenario: JP, id: 'jp-third', name: 'Third National Bank', city: 'Tokyo',
    blurb: 'Yasuda Zenjiro began by picking up small change and has never stopped. He lends on thin earnings, wants part of it back every year, and comes to look at the line on foot.',
    rate: 0.0175, cover: 0.8, commission: 0.02, term: 10, sinking: 0.03, construction: 0.005,
  },
  {
    scenario: JP, id: 'jp-130', name: 'Hundred and Thirtieth National Bank', city: 'Osaka',
    blurb: 'Matsumoto Jutaro\'s bank, which lends to Matsumoto Jutaro\'s railroads, mills, breweries and gas works. Yours too, if you can catch him between meetings.',
    rate: 0.02, cover: 0.7, commission: 0.03, term: 12, sinking: 0, construction: 0,
  },
  {
    scenario: JP, id: 'jp-thirteenth', name: 'Thirteenth National Bank', city: 'Osaka',
    blurb: 'The house of Konoike, which lent to half the lords of Japan and has not forgotten how that ended. Sound security, slowly considered.',
    rate: 0.0075, cover: 1.3, commission: 0.015, term: 12, sinking: 0.02, construction: false,
  },
  // The Rhine, Frankfurt and Berlin. A good Prussian road borrows at four and a half on what it calls priority bonds.
  {
    scenario: DE, id: 'de-oppenheim', name: 'Sal. Oppenheim jr. & Co.', city: 'Cologne',
    blurb: 'Abraham Oppenheim has stood behind the Rhenish Railway since the first shovel. The house likes the Rhine, likes iron rails, and knows what a tunnel costs.',
    rate: -0.02, cover: 1.15, commission: 0.02, term: 20, sinking: 0.005, construction: 0.005,
  },
  {
    scenario: DE, id: 'de-schaaffhausen', name: 'A. Schaaffhausen', city: 'Cologne',
    blurb: 'The biggest lender on the Rhine, with half its money in building lots and foundries. Easy terms while they last. In March 1848 it cannot pay, and the state turns it into a joint-stock bank.',
    rate: -0.01, cover: 0.85, commission: 0.025, term: 12, sinking: 0.01, construction: 0,
    until: ym(1848, 3),
  },
  {
    scenario: DE, id: 'de-schaaffhausen-bank', name: 'A. Schaaffhausen\'scher Bankverein', city: 'Cologne',
    blurb: 'The first joint-stock bank in Prussia, made in 1848 out of a failed one. Mr. Mevissen runs it, and he believes in railroads and coal in equal measure.',
    rate: -0.0125, cover: 0.9, commission: 0.025, term: 15, sinking: 0.01, construction: 0,
    from: ym(1848, 9),
  },
  {
    scenario: DE, id: 'de-rothschild', name: 'M. A. Rothschild & Sons', city: 'Frankfurt',
    blurb: 'Old Amschel lends to kings, and to railroads when a king asks him to. The cheapest money in Germany, and he wants to see twice the interest earned before he parts with it.',
    rate: -0.03, cover: 1.5, commission: 0.03, term: 30, sinking: 0.005, construction: false,
    until: ym(1901, 6),
  },
  {
    scenario: DE, id: 'de-bleichroder', name: 'S. Bleichröder', city: 'Berlin',
    blurb: 'Correspondent of the Rothschilds in Berlin, and banker to the Cologne and Minden. Careful, quick, and closer to the ministries every year.',
    rate: -0.0225, cover: 1.25, commission: 0.02, term: 25, sinking: 0.005, construction: false,
  },
  {
    scenario: DE, id: 'de-seehandlung', name: 'The Seehandlung', city: 'Berlin',
    blurb: 'The King\'s own trading house, which spins flax, grinds flour, paddles steamers and lends to railroads the ministry approves of. Slow to answer and slow to forget.',
    rate: -0.0175, cover: 1.1, commission: 0.01, term: 20, sinking: 0.02, construction: false,
  },
  {
    scenario: DE, id: 'de-disconto', name: 'Disconto-Gesellschaft', city: 'Berlin',
    blurb: 'Mr. Hansemann\'s bank. It gathers a dozen others into a syndicate and sells the whole of an issue in a week, for a share of it.',
    rate: -0.015, cover: 1, commission: 0.035, term: 25, sinking: 0.005, construction: 0.0025,
    from: ym(1856, 1),
  },
  {
    scenario: DE, id: 'de-darmstadt', name: 'Bank of Commerce and Industry', city: 'Darmstadt',
    blurb: 'Built on the pattern of the Crédit Mobilier. It takes shares as readily as bonds, likes a line under construction better than a finished one, and charges for its nerve.',
    rate: -0.005, cover: 0.75, commission: 0.045, term: 20, sinking: 0, construction: -0.0025,
    from: ym(1853, 4),
  },
  {
    scenario: DE, id: 'de-berenberg', name: 'Joh. Berenberg, Gossler & Co.', city: 'Hamburg',
    blurb: 'Hanseatic merchants two hundred and fifty years in trade, who sell a few good bonds to captains, widows and one another. Their word is their contract, and it is a short one.',
    rate: -0.0175, cover: 1.2, commission: 0.015, term: 10, sinking: 0, construction: false,
  },
  {
    scenario: DE, id: 'de-deutsche', name: 'Deutsche Bank', city: 'Berlin',
    blurb: 'It takes small savings over the counter, which the older houses thought beneath them, and so it always has money. It likes a long bond and a big line.',
    rate: -0.02, cover: 1.1, commission: 0.025, term: 30, sinking: 0.005, construction: 0.0025,
    from: ym(1876, 6),
  },
  {
    scenario: DE, id: 'de-handels', name: 'Berliner Handels-Gesellschaft', city: 'Berlin',
    blurb: 'Mr. Fürstenberg\'s house. It lends to men with ideas, on light railways, electric lamps and thin earnings, and charges for the pleasure of his conversation.',
    rate: -0.0075, cover: 0.75, commission: 0.035, term: 20, sinking: 0, construction: 0,
    from: ym(1883, 7),
  },
  ...WORLD_BANKS,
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

/** About what a country's houses ask over or under the American table. Where the rule of credit knows the country's own level, that much is taken back. */
const LOCAL: Record<Nation, number> = { us: 0, gb: -0.0165, de: -0.0165, jp: 0.0105 };

/** What one house would offer for this issue, or null if it won't take it. */
export function bankOffer(bank: Bank, inputs: BondInputs, year: number, month: number, open = bankOpen(bank, year, month)): BankOffer | null {
  if (!open) return null;
  // A stricter house sees less cover behind the same earnings.
  const offer = bondOffer({ ...inputs, operatingIncome: inputs.operatingIncome / bank.cover, bondInterest: inputs.bondInterest });
  if (!offer) return null;
  if (offer.security === 'construction' && bank.construction === false) return null;
  const own = inputs.credit?.level === undefined ? 0 : LOCAL[nationOf(eraOf())];
  const rate = offer.rate + (offer.security === 'construction' ? (bank.construction as number) : bank.rate - own);
  return { ...offer, rate: Math.round(rate * 10000) / 10000, bank: bank.id, commission: bank.commission, term: bank.term, sinking: bank.sinking };
}

/** A bond issue on the books, with the house that sold it and when it falls due. */
export interface BondIssue {
  bank: string;
  /** A private lender's name, where the bank is not a house: a baron, or the Street. */
  lender?: string;
  amount: number;
  rate: number;
  /** Year and month the principal falls due. */
  year: number;
  month: number;
  sinking: number;
}

/** Paid over par to call bonds in before they fall due. */
export const RETIRE_PREMIUM = 0.05;

/** One line of a road's bonded debt, for its ledger. */
export interface BondLine {
  /** Index into the company's issues, or -1 for bonds with no issue on record. */
  index: number;
  underwriter: string;
  amount: number;
  rate: number;
  /** Year and month due, when known. */
  due?: { year: number; month: number };
  sinking: number;
}

/**
 * Every issue on record, then the rest of the debt: the road's older
 * mortgages and any bonds paid to contractors, at what's left of the interest.
 */
export function bondLedger(c: { bonds: number; bondInterest: number; issues?: BondIssue[] }): BondLine[] {
  const lines: BondLine[] = (c.issues ?? []).map((i, index) => ({
    index, underwriter: i.lender ?? bankById(i.bank)?.name ?? i.bank, amount: i.amount, rate: i.rate, due: { year: i.year, month: i.month }, sinking: i.sinking,
  }));
  const onRecord = lines.reduce((s, l) => s + l.amount, 0);
  const rest = Math.max(0, c.bonds - onRecord);
  if (rest >= 1) {
    const interest = Math.max(0, c.bondInterest - lines.reduce((s, l) => s + l.amount * l.rate, 0));
    lines.push({ index: -1, underwriter: 'Older mortgages and contractors’ bonds', amount: rest, rate: interest / rest, sinking: 0 });
  }
  return lines;
}

/** Why these bonds can't be called in now, or null. */
export function retireProblem(c: { bonds: number; bondInterest: number; issues?: BondIssue[]; treasury: number }, index: number, amount: number): string | null {
  const line = bondLedger(c).find((l) => l.index === index);
  if (!line) return 'No such bonds.';
  if (!(amount > 0) || amount > line.amount + 0.5) return 'More than is outstanding.';
  if (c.treasury < amount * (1 + RETIRE_PREMIUM)) return 'Not enough in the treasury.';
  return null;
}

/** Call bonds in at the premium, from the treasury. Mutates the company; the caller checks retireProblem first. */
export function retireBonds(c: { bonds: number; bondInterest: number; issues?: BondIssue[]; treasury: number; constructionBonds: number }, index: number, amount: number): void {
  const line = bondLedger(c).find((l) => l.index === index)!;
  const a = Math.min(amount, line.amount);
  c.treasury -= a * (1 + RETIRE_PREMIUM);
  c.bonds -= a;
  c.bondInterest = Math.max(0, c.bondInterest - a * line.rate);
  c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
  if (index >= 0) {
    c.issues![index]!.amount -= a;
    c.issues = c.issues!.filter((i) => i.amount > 0.5);
  }
}

/** What an issue costs from now to its due date if it is held there: its interest, its sinking fund, and the whole sum paid. */
export interface BondLife {
  /** Months until it falls due; null when the date is not on record. */
  months: number | null;
  /** This year's interest at the present principal. */
  interestYear: number;
  /** Principal the sinking fund retires in the next twelve months. */
  sinkingYear: number;
  /** Interest from now until it falls due, as the sinking fund pays the principal down. */
  interestToDue: number | null;
  /** Interest and principal together, from now until it falls due. */
  paidToDue: number | null;
}

/** Walks an issue month by month to its due date, as bondsMonth does: interest on what is left, the sinking fund, then the rest at the end. */
export function bondLife(line: Pick<BondLine, 'amount' | 'rate' | 'sinking' | 'due'>, year: number, month: number): BondLife {
  const months = line.due ? Math.max(0, (line.due.year - year) * 12 + (line.due.month - month)) : null;
  let left = line.amount, interest = 0, sinkingYear = 0;
  const span = months ?? 12;
  for (let m = 0; m < span && left > 0; m++) {
    interest += (left * line.rate) / 12;
    const retire = line.sinking > 0 ? Math.min(left, Math.round((left * line.sinking) / 12)) : 0;
    if (m < 12) sinkingYear += retire;
    left -= retire;
  }
  return {
    months,
    interestYear: line.amount * line.rate,
    sinkingYear,
    interestToDue: months === null ? null : interest,
    paidToDue: months === null ? null : interest + line.amount,
  };
}
