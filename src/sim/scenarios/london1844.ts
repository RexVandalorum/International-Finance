import type { ScenarioDef } from '../types';

/**
 * London, 1844 to 1850: the railway mania and the crash of 1847.
 *
 * Prices and dividends are rough period-appropriate placeholders for the
 * prototype, not researched figures. Event dates are historical.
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
    { id: 'consols', name: '3% Consols', kind: 'bond', unit: 'per £100 stock', startPrice: 99, annualIncome: 3, volatility: 0.008, meanReversion: 0.3 },
    { id: 'london-birmingham', name: 'London & Birmingham Railway', kind: 'railway', unit: 'per share', startPrice: 105, annualIncome: 10, volatility: 0.035, meanReversion: 0.12 },
    { id: 'great-western', name: 'Great Western Railway', kind: 'railway', unit: 'per share', startPrice: 95, annualIncome: 8, volatility: 0.04, meanReversion: 0.12 },
    { id: 'midland', name: 'Midland Railway', kind: 'railway', unit: 'per share', startPrice: 80, annualIncome: 6, volatility: 0.055, meanReversion: 0.1 },
    { id: 'lw-bank', name: 'London & Westminster Bank', kind: 'bank', unit: 'per share', startPrice: 60, annualIncome: 3, volatility: 0.02, meanReversion: 0.2 },
    { id: 'wheat', name: 'Wheat', kind: 'commodity', unit: 'per quarter', startPrice: 2.55, annualIncome: 0, volatility: 0.05, meanReversion: 0.2 },
  ],
  events: [
    { year: 1844, month: 5, headline: 'George Hudson forms the Midland Railway by amalgamation', fundamentalShocks: { midland: 1.1 }, sentimentShift: 0.1 },
    { year: 1844, month: 7, headline: 'Bank Charter Act passes; the Bank of England gains control of the note issue', fundamentalShocks: { consols: 1.01 } },
    { year: 1845, month: 1, headline: 'Hundreds of railway bills crowd into Parliament; the public scrambles for scrip', fundamentalShocks: { 'london-birmingham': 1.12, 'great-western': 1.15, midland: 1.2 }, sentimentShift: 0.35 },
    { year: 1845, month: 9, headline: 'Potato blight reported in Ireland', fundamentalShocks: { wheat: 1.2 } },
    { year: 1845, month: 10, headline: 'The Bank of England raises its rate; railway calls fall due', sentimentShift: -0.25 },
    { year: 1846, month: 6, headline: 'Parliament repeals the Corn Laws', fundamentalShocks: { wheat: 0.9 } },
    { year: 1847, month: 4, headline: 'Grain imports drain gold abroad; money grows tight in the City', fundamentalShocks: { wheat: 1.15 }, sentimentShift: -0.3 },
    { year: 1847, month: 10, headline: 'Commercial crisis: houses fail and the Bank Charter Act is suspended', fundamentalShocks: { 'london-birmingham': 0.8, 'great-western': 0.75, midland: 0.7, 'lw-bank': 0.8, wheat: 0.8 }, sentimentShift: -0.7 },
    { year: 1848, month: 2, headline: 'Revolution in Paris; Louis-Philippe flees', fundamentalShocks: { consols: 0.98 }, sentimentShift: -0.2 },
    { year: 1849, month: 4, headline: "Shareholders' inquiries expose George Hudson's accounts", fundamentalShocks: { midland: 0.7 }, sentimentShift: -0.15 },
  ],
};
