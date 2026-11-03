import type { ScenarioDef } from '../types';

/**
 * London, 1844 to 1850: the railway mania and the crash of 1847.
 *
 * Prices, dividends and share counts are rough period-appropriate
 * placeholders for the prototype, not researched figures. Event dates are
 * historical. The Fenland Junction Railway is fictional.
 */
export const london1844: ScenarioDef = {
  id: 'london-1844',
  name: 'Railway Mania',
  city: 'London',
  startYear: 1844,
  startMonth: 1,
  endYear: 1850,
  endMonth: 12,
  startingCash: 10_000,
  instruments: [
    { id: 'consols', name: '3% Consols', kind: 'bond', unit: 'per £100 stock', startPrice: 99, annualIncome: 3, volatility: 0.008, meanReversion: 0.3, float: 10_000_000, blurb: 'The safest paper in the world.' },
    { id: 'london-birmingham', name: 'London & Birmingham Railway', kind: 'railway', unit: 'per share', startPrice: 105, annualIncome: 10, volatility: 0.035, meanReversion: 0.12, float: 40_000, blurb: 'A proven trunk line with a fat dividend.' },
    { id: 'great-western', name: 'Great Western Railway', kind: 'railway', unit: 'per share', startPrice: 95, annualIncome: 8, volatility: 0.04, meanReversion: 0.12, float: 50_000, blurb: "Brunel's broad gauge to Bristol." },
    { id: 'midland', name: 'Midland Railway', kind: 'railway', unit: 'per share', startPrice: 80, annualIncome: 6, volatility: 0.055, meanReversion: 0.1, float: 50_000, blurb: "Mr Hudson's line. His friends keep it buoyant." },
    { id: 'fenland', name: 'Fenland Junction Railway', kind: 'railway', unit: 'per share', startPrice: 20, annualIncome: 0.8, volatility: 0.05, meanReversion: 0.15, float: 3_000, shortInterest: 1_200, blurb: 'A thinly traded branch line. The bears have sold it short heavily.' },
    { id: 'lw-bank', name: 'London & Westminster Bank', kind: 'bank', unit: 'per share', startPrice: 60, annualIncome: 3, volatility: 0.02, meanReversion: 0.2, float: 20_000, blurb: 'The first joint-stock bank in London.' },
    { id: 'wheat', name: 'Wheat', kind: 'commodity', unit: 'per quarter', startPrice: 2.55, annualIncome: 0, volatility: 0.05, meanReversion: 0.2, float: 400_000, blurb: 'Bread for the nation, at the mercy of the weather.' },
  ],
  rivals: [
    { id: 'hudson', name: 'George Hudson', title: 'the Railway King', startingCash: 250_000, favourite: 'midland', avoids: ['consols', 'wheat', 'lw-bank'] },
  ],
  events: [
    { year: 1844, month: 5, headline: 'George Hudson forms the Midland Railway by amalgamation', fundamentalShocks: { midland: 1.1 }, sentimentShift: 0.1 },
    { year: 1844, month: 7, headline: 'Bank Charter Act passes; the Bank of England gains control of the note issue', fundamentalShocks: { consols: 1.01 } },
    {
      year: 1845, month: 1, headline: 'Hundreds of railway bills crowd into Parliament; the public scrambles for scrip',
      fundamentalShocks: { 'london-birmingham': 1.3, 'great-western': 1.35, midland: 1.45, fenland: 1.2 }, sentimentShift: 0.4,
      rumour: { monthsBefore: 2, text: 'Surveyors are said to be booked solid for the coming session of Parliament' },
    },
    {
      year: 1845, month: 9, headline: 'Potato blight reported in Ireland', fundamentalShocks: { wheat: 1.2 },
      rumour: { monthsBefore: 1, text: 'Letters from Cork speak of a strange rot in the potato fields' },
    },
    { year: 1845, month: 10, headline: 'The Bank of England raises its rate; railway calls fall due', fundamentalShocks: { 'london-birmingham': 0.92, 'great-western': 0.9, midland: 0.9 }, sentimentShift: -0.25 },
    {
      year: 1846, month: 6, headline: 'Parliament repeals the Corn Laws', fundamentalShocks: { wheat: 0.9 },
      rumour: { monthsBefore: 3, text: 'Sir Robert Peel is said to be converted to free trade in corn' },
    },
    { year: 1847, month: 4, headline: 'Grain imports drain gold abroad; money grows tight in the City', fundamentalShocks: { wheat: 1.15 }, sentimentShift: -0.3 },
    {
      year: 1847, month: 10, headline: 'Commercial crisis: houses fail and the Bank Charter Act is suspended',
      fundamentalShocks: { 'london-birmingham': 0.7, 'great-western': 0.62, midland: 0.6, fenland: 0.6, 'lw-bank': 0.8, wheat: 0.8 }, sentimentShift: -0.7,
      rumour: { monthsBefore: 2, text: 'Bill brokers whisper that Lombard Street is refusing good paper' },
    },
    { year: 1848, month: 2, headline: 'Revolution in Paris; Louis-Philippe flees', fundamentalShocks: { consols: 0.98, 'london-birmingham': 0.92, 'great-western': 0.9, midland: 0.9 }, sentimentShift: -0.2 },
    {
      year: 1849, month: 4, headline: "Shareholders' inquiries expose George Hudson's accounts; the Railway King resigns", fundamentalShocks: { midland: 0.7 }, sentimentShift: -0.15,
      rivalExit: 'hudson',
      rumour: { monthsBefore: 2, text: 'A York shareholder is asking awkward questions about Mr Hudson’s dividends' },
    },
  ],
  falseRumours: [
    { text: 'It is said the {name} will raise its dividend', direction: 1 },
    { text: 'A great house is said to be buying {name} quietly', direction: 1 },
    { text: 'Word in the coffee houses is that {name} has found a rich new traffic', direction: 1 },
    { text: 'Whispers that the {name} directors are selling their own shares', direction: -1 },
    { text: 'A clerk is said to have seen alarming figures in the {name} books', direction: -1 },
    { text: 'Gossip has it that {name} faces a ruinous lawsuit', direction: -1 },
  ],
};
