import type { InstrumentDef, ScenarioDef } from '../types';

/**
 * London, 1844 to 1850: the railway mania and the crash of 1847.
 *
 * Prices, dividends and share counts are rough period-appropriate
 * placeholders for the prototype, not researched figures. Event dates are
 * historical. The Fenland Junction Railway is fictional. All prices are
 * quoted in pounds sterling, foreign bonds per £100 nominal.
 */

const government: InstrumentDef[] = [
  { id: 'consols', name: '3% Consols', sector: 'government', region: 'britain', unit: 'per £100 stock', startPrice: 99, annualIncome: 3, volatility: 0.008, meanReversion: 0.3, float: 10_000_000, blurb: 'The safest paper in the world.' },
  { id: 'french-rentes', name: 'French 3% Rentes', sector: 'government', region: 'france', unit: 'per £100', startPrice: 82, annualIncome: 3, volatility: 0.012, meanReversion: 0.25, float: 5_000_000, defaultRisk: 0.0005, blurb: 'The debt of the July Monarchy. Sound, while the King keeps his throne.' },
  { id: 'russian-5', name: 'Russian 5% Loan', sector: 'government', region: 'russia', unit: 'per £100', startPrice: 110, annualIncome: 5, volatility: 0.01, meanReversion: 0.25, float: 1_000_000, defaultRisk: 0.0003, blurb: 'The Tsar always pays. So far.' },
  { id: 'spanish-actives', name: 'Spanish Active Bonds', sector: 'government', region: 'spain', unit: 'per £100', startPrice: 24, annualIncome: 3, volatility: 0.06, meanReversion: 0.12, float: 2_000_000, startsDefaulted: true, resumeChance: 0.012, defaultRisk: 0.02, blurb: 'In default. A gamble on Madrid ever paying again.' },
  { id: 'pennsylvania-5', name: 'Pennsylvania 5% State Stock', sector: 'government', region: 'usa', unit: 'per £100', startPrice: 68, annualIncome: 5, volatility: 0.03, meanReversion: 0.15, float: 400_000, startsDefaulted: true, defaultRisk: 0.004, blurb: 'Stopped paying in 1842. Sydney Smith wants his money back.' },
  { id: 'us-6', name: 'United States 6% Loan', sector: 'government', region: 'usa', unit: 'per £100', startPrice: 102, annualIncome: 6, volatility: 0.015, meanReversion: 0.2, float: 600_000, defaultRisk: 0.0005, blurb: 'Federal debt, unlike the states, is honoured.' },
];

const railways: InstrumentDef[] = [
  { id: 'london-birmingham', name: 'London & Birmingham Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 105, annualIncome: 10, volatility: 0.035, meanReversion: 0.12, float: 40_000, blurb: 'A proven trunk line with a fat dividend.' },
  { id: 'great-western', name: 'Great Western Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 95, annualIncome: 8, volatility: 0.04, meanReversion: 0.12, float: 50_000, blurb: "Brunel's broad gauge to Bristol." },
  { id: 'midland', name: 'Midland Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 80, annualIncome: 6, volatility: 0.055, meanReversion: 0.1, float: 50_000, blurb: "Mr Hudson's line. His friends keep it buoyant." },
  { id: 'york-north-midland', name: 'York & North Midland Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 60, annualIncome: 5, volatility: 0.06, meanReversion: 0.1, float: 30_000, blurb: 'Another Hudson line. Its dividends are generous, perhaps too generous.' },
  { id: 'eastern-counties', name: 'Eastern Counties Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 14, annualIncome: 0.5, volatility: 0.07, meanReversion: 0.1, float: 150_000, blurb: 'Cheap shares and a poor line. The public loves it.' },
  { id: 'south-eastern', name: 'South Eastern Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 36, annualIncome: 1.8, volatility: 0.045, meanReversion: 0.12, float: 60_000, blurb: 'London to Dover, and the Channel packets.' },
  { id: 'fenland', name: 'Fenland Junction Railway', sector: 'railway', region: 'britain', unit: 'per share', startPrice: 20, annualIncome: 0.8, volatility: 0.05, meanReversion: 0.15, float: 3_000, shortInterest: 1_200, blurb: 'A thinly traded branch line. The bears have sold it short heavily.' },
];

const companies: InstrumentDef[] = [
  { id: 'lw-bank', name: 'London & Westminster Bank', sector: 'banking', region: 'britain', unit: 'per share', startPrice: 60, annualIncome: 3, volatility: 0.02, meanReversion: 0.2, float: 20_000, blurb: 'The first joint-stock bank in London.' },
  { id: 'p-and-o', name: 'Peninsular & Oriental Steam Navigation', sector: 'shipping', region: 'britain', unit: 'per share', startPrice: 50, annualIncome: 3, volatility: 0.03, meanReversion: 0.15, float: 30_000, blurb: 'Mail steamers to Gibraltar, Alexandria and India.' },
  { id: 'general-steam', name: 'General Steam Navigation', sector: 'shipping', region: 'britain', unit: 'per share', startPrice: 18, annualIncome: 0.9, volatility: 0.035, meanReversion: 0.15, float: 40_000, blurb: 'Coastal and Continental steamers from the Thames.' },
  { id: 'alliance', name: 'Alliance Assurance', sector: 'insurance', region: 'britain', unit: 'per share', startPrice: 22, annualIncome: 1, volatility: 0.015, meanReversion: 0.2, float: 50_000, blurb: 'Founded by Nathan Rothschild and Moses Montefiore.' },
];

const commodities: InstrumentDef[] = [
  { id: 'wheat', name: 'Wheat', sector: 'commodity', region: 'britain', unit: 'per quarter', startPrice: 2.55, annualIncome: 0, volatility: 0.05, meanReversion: 0.2, float: 400_000, blurb: 'Bread for the nation, at the mercy of the weather.' },
  { id: 'cotton', name: 'American Cotton', sector: 'commodity', region: 'usa', unit: 'per bale', startPrice: 8, annualIncome: 0, volatility: 0.05, meanReversion: 0.2, float: 300_000, blurb: 'Landed at Liverpool for the Lancashire mills.' },
  { id: 'sugar', name: 'West India Sugar', sector: 'commodity', region: 'britain', unit: 'per cwt', startPrice: 1.7, annualIncome: 0, volatility: 0.04, meanReversion: 0.2, float: 500_000, blurb: 'Protected by duties on foreign sugar, for now.' },
  { id: 'iron', name: 'Pig Iron', sector: 'commodity', region: 'britain', unit: 'per ton', startPrice: 4.5, annualIncome: 0, volatility: 0.05, meanReversion: 0.18, float: 200_000, blurb: 'Every mile of railway needs a hundred tons of it.' },
];

export const london1844: ScenarioDef = {
  id: 'london-1844',
  name: 'Railway Mania',
  city: 'London',
  startYear: 1844,
  startMonth: 1,
  endYear: 1850,
  endMonth: 12,
  startingCash: 10_000,
  instruments: [...government, ...railways, ...companies, ...commodities],
  rivals: [
    { id: 'hudson', name: 'George Hudson', title: 'the Railway King', startingCash: 250_000, favourite: 'midland', sectors: ['railway'] },
  ],
  events: [
    { year: 1844, month: 5, headline: 'George Hudson forms the Midland Railway by amalgamation', fundamentalShocks: { midland: 1.1 }, sentimentShift: 0.1 },
    { year: 1844, month: 7, headline: 'Bank Charter Act passes; the Bank of England gains control of the note issue', fundamentalShocks: { consols: 1.01 }, moodShifts: { banking: 0.1 } },
    {
      year: 1845, month: 1, headline: 'Hundreds of railway bills crowd into Parliament; the public scrambles for scrip',
      sectorShocks: { railway: 1.35 }, fundamentalShocks: { iron: 1.3, 'eastern-counties': 1.2 }, sentimentShift: 0.4, moodShifts: { railway: 0.5 },
      rumour: { monthsBefore: 2, text: 'Surveyors are said to be booked solid for the coming session of Parliament' },
    },
    {
      year: 1845, month: 2, headline: 'Pennsylvania resumes paying interest on its state debt', resumes: ['pennsylvania-5'], moodShifts: { usa: 0.3 },
      rumour: { monthsBefore: 2, text: 'Letters from Harrisburg say the legislature means to pay its foreign creditors' },
    },
    {
      year: 1845, month: 9, headline: 'Potato blight reported in Ireland', fundamentalShocks: { wheat: 1.2 },
      rumour: { monthsBefore: 1, text: 'Letters from Cork speak of a strange rot in the potato fields' },
    },
    { year: 1845, month: 10, headline: 'The Bank of England raises its rate; railway calls fall due', sectorShocks: { railway: 0.9 }, fundamentalShocks: { iron: 0.92 }, sentimentShift: -0.25, moodShifts: { railway: -0.3 } },
    { year: 1846, month: 5, headline: 'The United States declares war on Mexico', moodShifts: { usa: -0.2 }, fundamentalShocks: { 'us-6': 0.97, cotton: 1.05 } },
    {
      year: 1846, month: 6, headline: 'Parliament repeals the Corn Laws', fundamentalShocks: { wheat: 0.9 },
      rumour: { monthsBefore: 3, text: 'Sir Robert Peel is said to be converted to free trade in corn' },
    },
    { year: 1846, month: 8, headline: 'The Sugar Duties Act opens Britain to slave-grown foreign sugar', fundamentalShocks: { sugar: 0.82 } },
    {
      year: 1846, month: 10, headline: 'The American cotton crop is short; Liverpool prices leap', fundamentalShocks: { cotton: 1.3 },
      rumour: { monthsBefore: 1, text: 'Packet letters from New Orleans tell of rain and worm in the cotton fields' },
    },
    { year: 1846, month: 11, headline: 'Harvest failure across France; bread riots in the provinces', fundamentalShocks: { 'french-rentes': 0.96, wheat: 1.08 }, moodShifts: { france: -0.3 } },
    { year: 1847, month: 4, headline: 'Grain imports drain gold abroad; money grows tight in the City', fundamentalShocks: { wheat: 1.15 }, sentimentShift: -0.3, moodShifts: { banking: -0.2 } },
    {
      year: 1847, month: 10, headline: 'Commercial crisis: houses fail and the Bank Charter Act is suspended',
      sectorShocks: { railway: 0.62, banking: 0.8, shipping: 0.85, insurance: 0.9 }, fundamentalShocks: { wheat: 0.8, iron: 0.65, sugar: 0.85, cotton: 0.85 },
      sentimentShift: -0.7, moodShifts: { britain: -0.3, railway: -0.5, banking: -0.5 },
      rumour: { monthsBefore: 2, text: 'Bill brokers whisper that Lombard Street is refusing good paper' },
    },
    {
      year: 1848, month: 2, headline: 'Revolution in Paris; Louis-Philippe flees and a republic is proclaimed',
      fundamentalShocks: { consols: 0.98, 'french-rentes': 0.55 }, sectorShocks: { railway: 0.92 }, sentimentShift: -0.2, moodShifts: { france: -0.9 },
      rumour: { monthsBefore: 1, text: 'Paris correspondents report banquets, crowds and a nervous Garde nationale' },
    },
    { year: 1848, month: 3, headline: 'Revolution spreads to Vienna and Berlin; Metternich falls', fundamentalShocks: { 'russian-5': 0.95 }, moodShifts: { russia: -0.2, france: -0.2, spain: -0.2 } },
    { year: 1848, month: 12, headline: 'Louis-Napoléon Bonaparte is elected President of France', fundamentalShocks: { 'french-rentes': 1.25 }, moodShifts: { france: 0.5 } },
    { year: 1849, month: 1, headline: 'Gold discovered in California; ships crowd for San Francisco', fundamentalShocks: { 'us-6': 1.03, 'p-and-o': 1.05 }, moodShifts: { usa: 0.4, shipping: 0.3 } },
    {
      year: 1849, month: 4, headline: "Shareholders' inquiries expose George Hudson's accounts; the Railway King resigns",
      fundamentalShocks: { midland: 0.7, 'york-north-midland': 0.55, 'eastern-counties': 0.8 }, sentimentShift: -0.15, moodShifts: { railway: -0.3 },
      rivalExit: 'hudson',
      rumour: { monthsBefore: 2, text: 'A York shareholder is asking awkward questions about Mr Hudson’s dividends' },
    },
    { year: 1850, month: 3, headline: 'Railway traffic receipts climb; the lines that survived begin to pay', sectorShocks: { railway: 1.1 }, fundamentalShocks: { iron: 1.1 }, moodShifts: { railway: 0.2 } },
  ],
  falseRumours: [
    { text: 'It is said the {name} will raise its dividend', direction: 1 },
    { text: 'A great house is said to be buying {name} quietly', direction: 1 },
    { text: 'Word in the coffee houses is that {name} has found rich new business', direction: 1 },
    { text: 'Whispers that the {name} directors are selling their own shares', direction: -1 },
    { text: 'A clerk is said to have seen alarming figures in the {name} books', direction: -1 },
    { text: 'Gossip has it that {name} faces a ruinous lawsuit', direction: -1 },
  ],
};
