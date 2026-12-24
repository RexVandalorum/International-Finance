import type { StateBillSpec, StateBillId, StateLawId } from './stateBills';

// The Prussian chamber's railroad bills. Prussia is the one German state with
// a parliament worth lobbying. Its lower house takes up the same questions as
// an American legislature in other clothes, and one of its own: what to do
// with the railroad tax, which von der Heydt meant to spend on buying the
// railroads up. From the autumn of 1854 a house of lords sits above it, full
// of landowners, and can throw out what the deputies pass.

/** The chamber that takes these bills, and the first year it sits as a parliament of deputies elected by the three classes. */
export const BILL_CHAMBER = 'Prussia';
export const CHAMBER_FROM = 1849;

export const GERMAN_STATE_BILLS: Partial<Record<StateBillId, StateBillSpec>> = {
  aidAct: {
    title: 'A bill of grants for new lines', good: true, from: 1849, start: -0.05,
    blurb: 'The state to pay so much a mile toward railroads in the provinces that have none.',
    ifPassed: 'For five years every new line in Prussia, yours and your rivals\', is paid for by the mile.',
    lobby: [{ who: 'The deputies who watch the budget', push: -0.02 }, { who: 'The country districts of the east', push: 0.015 }],
  },
  rightOfWay: {
    title: 'An expropriation law', good: true, from: 1849, start: 0,
    blurb: 'One short procedure for taking land for a railroad, in place of the law of 1838 and its appeals.',
    ifPassed: 'For two years new lines into or out of Prussia cost 8% less.',
    lobby: [{ who: 'The estate owners', push: -0.02 }, { who: 'The chambers of commerce', push: 0.01 }],
  },
  incorporation: {
    title: 'A free concessions law', good: true, from: 1849, start: -0.02,
    blurb: 'Any company with its stock subscribed and its plans approved to have its concession, without waiting on the King\'s grace.',
    ifPassed: 'Concessions in Prussia come more easily, to you and to your rivals.',
    lobby: [{ who: 'The ministry', push: -0.02 }, { who: 'The liberals and the chambers of commerce', push: 0.015 }],
  },
  railTax: {
    title: 'The railroad tax', good: false, from: 1852, start: 0.12,
    blurb: 'Every private railroad to pay a part of its profit, from a fortieth of a small one to a fifth of all above six percent, and the Crown to spend the money on railroad shares.',
    ifPassed: 'Each January the private roads pay a tax on their profit, and the Crown buys their shares with it.',
    lobby: [{ who: 'Von der Heydt and his officials', push: 0.02 }, { who: 'The railroad directors', push: -0.015 }],
  },
  stockLaw: {
    title: 'The night mail law', good: false, from: 1849, start: -0.05,
    blurb: 'Every railroad to run a train through the night for the royal mails, full or empty.',
    ifPassed: 'Running costs rise on the miles your roads run in Prussia.',
    lobby: [{ who: 'The Post Office', push: 0.025 }, { who: 'The railroad directors', push: -0.015 }],
  },
  taxToBudget: {
    title: 'A bill to put the railroad tax in the budget', good: true, from: 1856, start: 0.02,
    blurb: 'The money the railroads pay to go to the treasury like any other tax. The Crown would buy no more shares with it.',
    ifPassed: 'The roads go on paying the tax, and the Crown stops buying their shares. It gives no more guarantees either.',
    lobby: [{ who: 'Von der Heydt and his officials', push: -0.015 }, { who: 'The liberals', push: 0.02 }],
  },
  purchase: {
    title: 'The railroad purchase bill', good: false, from: 1879, start: 0.15,
    blurb: 'Money for the state to buy the railroads whose shareholders have taken its terms. Bismarck has staked himself on it.',
    ifPassed: 'The state buys the railroads that have said yes. If it is beaten, no more offers come before the next election.',
    lobby: [{ who: 'Bismarck and Maybach', push: 0.03 }, { who: 'The railroad directors and the free traders', push: -0.01 }],
  },
  canal: {
    title: 'The canal bill', good: false, from: 1899, start: 0,
    blurb: 'The Emperor wants a canal from the Rhine to the Elbe, so that barges can take Ruhr coal to Berlin.',
    ifPassed: 'Barges begin to run some years on, and take a quarter of the coal and a fifth of the grain from the railroads beside them.',
    lobby: [{ who: 'The Emperor and the chambers of commerce of the west', push: 0.02 }, { who: 'The squires of the east', push: -0.025 }],
  },
};

export const GERMAN_LAW_TITLES: Partial<Record<StateLawId, string>> = {
  incorporation: 'the free concessions law',
  railTax: 'the railroad tax',
  stockLaw: 'the night mail law',
  taxToBudget: 'the act that put the railroad tax in the budget',
};

/** Bills von der Heydt and his enemies bring in on their dates, the year and month each is laid before the house, and the months to the vote. */
export const GERMAN_BILL_DATES: readonly { id: StateBillId; at: readonly [number, number]; months: number; support: number; /** Up to the name of the house. */ brings: string; /** Where this year's bill is not the usual one. */ blurb?: string }[] = [
  { id: 'railTax', at: [1853, 1], months: 5, support: 0.2, brings: 'Von der Heydt lays the railroad tax before' },
  { id: 'taxToBudget', at: [1859, 1], months: 5, support: 0.12, brings: 'The liberals bring a bill to put the railroad tax in the budget before' },
  { id: 'canal', at: [1899, 3], months: 5, support: 0.02, brings: 'The Emperor\'s ministers lay the canal bill before' },
  { id: 'canal', at: [1901, 1], months: 4, support: 0, brings: 'The Emperor has dismissed the officials who voted against him, and the canal bill comes back before' },
  {
    id: 'canal', at: [1904, 4], months: 10, support: 0.12, brings: 'The canal bill comes a third time before',
    blurb: 'It stops at Hanover now, and the squires are promised that the Elbe will never see it. Boats would run from 1915.',
  },
];

/** The upper house sits as a house of lords from October 12, 1854. */
export const LORDS_FROM = 1854 + 9 / 12;
/** Odds the lords throw out a bill the railroads want, and one they do not. */
export const LORDS_AGAINST = 0.2;
export const LORDS_FOR = 0.05;
/** A Junker has a seat there and cousins on every bench. */
export const JUNKER_SWAY = 0.3;
/** Odds they throw out the purchase of the railroads for him. */
export const JUNKER_PURCHASE = 0.12;
