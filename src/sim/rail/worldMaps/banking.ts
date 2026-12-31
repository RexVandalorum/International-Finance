import type { BankHouse, HouseMarket } from '../bankHouses';
import type { Bank } from '../banks';
import type { BrokerHouse } from '../broker';
import type { HouseDay } from '../houseDays';
import { CHINA, EUROPE, INDIA, RUSSIA, SOUTH_AMERICA } from './exchanges';

// The money houses of the maps of the wider world: the banks that sell a
// road's bonds (banks.ts), the brokers who keep an account for you
// (broker.ts), and the banking houses whose books are kept month by month
// (bankHouses.ts), with the days history had down for them (houseDays.ts).
// Their sums are in the books' dollars, at the size of each map's first
// year, and from memory: who stood and who fell, and roughly when, are the
// record. Several brokers are made up, as the curb brokers of the other maps
// are.

const ym = (year: number, month: number) => year * 12 + month;
const at = (year: number, month: number) => year * 12 + month - 1;

export type WorldBrokerId =
  | 'sa-murrieta' | 'sa-bunge' | 'sa-irigoyen'
  | 'eu-camondo' | 'eu-moreau' | 'eu-coulisse'
  | 'ru-kokorin' | 'ru-zaks' | 'ru-gostiny'
  | 'ind-roychand' | 'ind-forbes' | 'ind-dalal'
  | 'cn-benjamin' | 'cn-wang' | 'cn-teahouse';

// Who sells a road's bonds.
export const WORLD_BANKS: Bank[] = [
  {
    scenario: SOUTH_AMERICA, id: 'sa-barings', name: 'Baring Brothers & Co.', city: 'London',
    blurb: 'The house that floated Buenos Aires, its waterworks and half its railroads. Cheap money, if the board in Bishopsgate likes the look of you.',
    rate: -0.005, cover: 1.2, commission: 0.025, term: 30, sinking: 0.005, construction: 0.01, until: ym(1890, 11),
  },
  {
    scenario: SOUTH_AMERICA, id: 'sa-rothschild', name: 'N. M. Rothschild & Sons', city: 'London',
    blurb: 'The bankers of the Empire of Brazil, and since 1889 of the Republic, which they find less amusing. They want the strongest roads and a sinking fund.',
    rate: -0.0075, cover: 1.5, commission: 0.02, term: 30, sinking: 0.01, construction: false,
  },
  {
    scenario: SOUTH_AMERICA, id: 'sa-london-plate', name: 'London and River Plate Bank', city: 'Buenos Aires and London',
    blurb: 'Sells sterling debentures for the Argentine roads to the vicarages of England. Ordinary terms, and a manager who has seen the line.',
    rate: 0, cover: 1.05, commission: 0.025, term: 25, sinking: 0.005, construction: 0.01,
  },
  {
    scenario: SOUTH_AMERICA, id: 'sa-tornquist', name: 'Ernesto Tornquist & Co.', city: 'Buenos Aires',
    blurb: 'Tornquist lends on thin earnings and wants part of it back each year. He knows every estanciero in the province and how much each owes.',
    rate: 0.015, cover: 0.85, commission: 0.025, term: 12, sinking: 0.025, construction: 0.005,
  },
  {
    scenario: SOUTH_AMERICA, id: 'sa-murrieta-bonds', name: 'C. de Murrieta & Co.', city: 'London',
    blurb: 'Spanish merchants in the City, who will sell the bonds of any province on the Plate that has a band and a governor.',
    rate: 0.01, cover: 0.75, commission: 0.035, term: 20, sinking: 0, construction: 0, until: ym(1890, 12),
  },
  {
    scenario: EUROPE, id: 'eu-rothschild', name: 'de Rothschild Frères', city: 'Paris',
    blurb: 'Rue Laffitte. The cheapest money in Europe, for a road the Baron already knows, and he knows most of them.',
    rate: -0.01, cover: 1.5, commission: 0.02, term: 40, sinking: 0.005, construction: false,
  },
  {
    scenario: EUROPE, id: 'eu-credit-lyonnais', name: 'Crédit Lyonnais', city: 'Lyons and Paris',
    blurb: 'Sells railroad obligations at the counter in every town in France, three hundred francs at a time, to people who will never sell them.',
    rate: -0.0025, cover: 1.15, commission: 0.025, term: 50, sinking: 0.005, construction: false,
  },
  {
    scenario: EUROPE, id: 'eu-societe-generale', name: 'Société Générale', city: 'Paris',
    blurb: 'Ordinary terms on ordinary roads, from a bank founded to do what the Crédit Mobilier did without doing what it did at the end.',
    rate: 0, cover: 1, commission: 0.025, term: 30, sinking: 0.005, construction: 0.01,
  },
  {
    scenario: EUROPE, id: 'eu-creditanstalt', name: 'Creditanstalt', city: 'Vienna',
    blurb: 'Lends on lines still being built in the Empire and beyond it. Costly, and costlier after the spring of 1873.',
    rate: 0.0125, cover: 0.85, commission: 0.03, term: 20, sinking: 0.01, construction: 0.005,
  },
  {
    scenario: EUROPE, id: 'eu-union-generale', name: 'Union Générale', city: 'Paris and Lyons',
    blurb: 'Monsieur Bontoux will lend to anything in the Balkans with a bishop and a concession.',
    rate: 0.015, cover: 0.7, commission: 0.03, term: 15, sinking: 0, construction: 0, from: ym(1878, 6), until: ym(1882, 1),
  },
  {
    scenario: RUSSIA, id: 'ru-international', name: 'St. Petersburg International Commercial Bank', city: 'St. Petersburg',
    blurb: 'Sells Russian railroad bonds in Berlin, with the Treasury\'s guarantee printed on the back in German.',
    rate: 0, cover: 1.1, commission: 0.03, term: 40, sinking: 0.005, construction: 0.005,
  },
  {
    scenario: RUSSIA, id: 'ru-discount', name: 'St. Petersburg Discount and Loan Bank', city: 'St. Petersburg',
    blurb: 'Lends to concessionaires on the strength of the concession, which is to say on the strength of the minister.',
    rate: 0.01, cover: 0.85, commission: 0.03, term: 20, sinking: 0.01, construction: 0,
  },
  {
    scenario: RUSSIA, id: 'ru-mendelssohn', name: 'Mendelssohn & Co.', city: 'Berlin',
    blurb: 'The Tsar\'s bankers in Berlin, and very particular about whose bonds they put their name to.',
    rate: -0.005, cover: 1.4, commission: 0.025, term: 50, sinking: 0.005, construction: false,
  },
  {
    scenario: RUSSIA, id: 'ru-volga-kama', name: 'Volga-Kama Commercial Bank', city: 'St. Petersburg and Kazan',
    blurb: 'The merchants of the Volga, who want short bonds and a part of them back every year.',
    rate: 0.015, cover: 0.9, commission: 0.025, term: 10, sinking: 0.03, construction: 0.005,
  },
  {
    scenario: INDIA, id: 'ind-guaranteed', name: 'The India Office', city: 'Whitehall',
    blurb: 'The Secretary of State will put his guarantee of five percent on the bonds of a road that the Government of India wants built, and nowhere else.',
    rate: -0.015, cover: 1.6, commission: 0.01, term: 40, sinking: 0, construction: false,
  },
  {
    scenario: INDIA, id: 'ind-bengal', name: 'Bank of Bengal', city: 'Calcutta',
    blurb: 'Rupee debentures for a road with earnings to show. It keeps the Government\'s money and the Government\'s manners.',
    rate: 0, cover: 1.2, commission: 0.02, term: 25, sinking: 0.01, construction: false,
  },
  {
    scenario: INDIA, id: 'ind-bombay', name: 'Bank of Bombay', city: 'Bombay',
    blurb: 'Ordinary terms, from a bank that remembers 1865 and says so in every letter.',
    rate: 0.005, cover: 1, commission: 0.025, term: 20, sinking: 0.01, construction: 0.01,
  },
  {
    scenario: INDIA, id: 'ind-arbuthnot', name: 'Arbuthnot & Co.', city: 'Madras',
    blurb: 'The oldest agency house in Madras. It will lend on a light line still being laid, and on almost anything else.',
    rate: 0.0125, cover: 0.8, commission: 0.03, term: 15, sinking: 0.01, construction: 0, until: ym(1906, 10),
  },
  {
    scenario: CHINA, id: 'cn-hsbc', name: 'Hongkong and Shanghai Banking Corporation', city: 'Shanghai',
    blurb: 'Sterling bonds on the customs or the salt, sold in London. The cheapest money in China, if the Legation approves of you.',
    rate: -0.005, cover: 1.4, commission: 0.025, term: 30, sinking: 0.01, construction: false,
  },
  {
    scenario: CHINA, id: 'cn-specie', name: 'Yokohama Specie Bank', city: 'Shanghai',
    blurb: 'Lends on mines and railroads that Tokyo would like a say in, and takes the say.',
    rate: 0.005, cover: 0.9, commission: 0.025, term: 20, sinking: 0.01, construction: 0.005,
  },
  {
    scenario: CHINA, id: 'cn-russo-chinese', name: 'Russo-Chinese Bank', city: 'Shanghai and Peking',
    blurb: 'French money and Russian ministers. Short terms, and questions about where the line runs.',
    rate: 0.01, cover: 0.85, commission: 0.03, term: 15, sinking: 0.01, construction: 0.005,
  },
  {
    scenario: CHINA, id: 'cn-communications', name: 'Bank of Communications', city: 'Peking and Shanghai',
    blurb: 'Mr. Liang\'s bank, founded to buy back the railroads from the foreigners. It lends to Chinese roads that the Ministry likes.',
    rate: 0.0125, cover: 0.95, commission: 0.02, term: 15, sinking: 0.02, construction: 0.005, from: ym(1908, 3),
  },
];

export const WORLD_BROKERS: Record<WorldBrokerId, BrokerHouse> = {
  // The Bolsa in the calle San Martín, and the River Plate list in London.
  'sa-murrieta': {
    scenario: SOUTH_AMERICA, id: 'sa-murrieta', name: 'C. de Murrieta and Company', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'Spanish merchants of the City who sell the bonds of the River Plate provinces, and buy them for their friends.',
    fails: { year: 1890, month: 12, recovers: 0.6, text: 'C. de Murrieta and Company cannot meet its bills. It is holding the bonds of the province of Santa Fe and nobody will buy them.' },
  },
  'sa-bunge': {
    scenario: SOUTH_AMERICA, id: 'sa-bunge', name: 'Bunge and Born', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Grain merchants from Antwerp, who know what the harvest is before the farmers do. They look at an account once a quarter.',
  },
  'sa-irigoyen': {
    scenario: SOUTH_AMERICA, id: 'sa-irigoyen', name: 'Tomás Irigoyen, of the gold corner', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 500,
    blurb: 'He deals in gold and cédulas at the foot of the Bolsa stairs for clerks, priests and lieutenants of the national guard, and keeps a little of most of them.',
  },
  // The Bourse, the parquet and the coulisse.
  'eu-camondo': {
    scenario: EUROPE, id: 'eu-camondo', name: 'I. Camondo and Company', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'The Camondos were the bankers of Constantinople before they came to Paris, and still hear from it before anyone else does.',
  },
  'eu-moreau': {
    scenario: EUROPE, id: 'eu-moreau', name: 'Moreau, agent de change', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'One of the sixty sworn brokers of the parquet. He buys rente for notaries and widows, and thinks a share a thing for Belgians.',
  },
  'eu-coulisse': {
    scenario: EUROPE, id: 'eu-coulisse', name: 'Gustave Pelletier, of the coulisse', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 1_000,
    blurb: 'He deals outside the railings on the steps of the Bourse, in anything that moves, and has been warned by the police twice.',
    fails: { year: 1882, month: 2, recovers: 0.3, text: 'Gustave Pelletier of the coulisse was carrying three hundred Union Générale shares for his customers on credit, and has gone to Brussels. His customers will get about thirty centimes on the franc.' },
  },
  // The Exchange on the Strelka.
  'ru-kokorin': {
    scenario: RUSSIA, id: 'ru-kokorin', name: 'Ivan Kokorin, sworn broker', good: 'governments', bad: 'slow', fee: 0.005, commission: 0.00125, minimum: 2_000,
    blurb: 'A merchant of the First Guild with a beard to his waist. He buys prize bonds and State Bank notes, and reads the newspapers once a week.',
  },
  'ru-zaks': {
    scenario: RUSSIA, id: 'ru-zaks', name: 'Zaks and Company', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Their cousin is a secretary in the Ministry of Ways and Communications, and they know which concession is to be granted before the concessionaire does.',
  },
  'ru-gostiny': {
    scenario: RUSSIA, id: 'ru-gostiny', name: 'Fyodor Lapin, in the Gostiny Dvor', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 300,
    blurb: 'He deals in prize bond tickets by the half and the quarter, from a stall in the arcade, for cooks, cabmen and junior officers.',
  },
  // Dalal Street and the Cotton Green.
  'ind-roychand': {
    scenario: INDIA, id: 'ind-roychand', name: 'Premchand Roychand', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'The Cotton King, who in 1865 made the whole of Bombay buy shares and then made it sell them. He has paid his debts and founded a university library, and he still likes a rising market.',
  },
  'ind-forbes': {
    scenario: INDIA, id: 'ind-forbes', name: 'Forbes and Company', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'The oldest agency house in Bombay. It buys Government paper for the officers of the Presidency and has never bought a share it could not explain.',
  },
  'ind-dalal': {
    scenario: INDIA, id: 'ind-dalal', name: 'Narottam Kalidas, under the banyan tree', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 500,
    blurb: 'He deals in mill shares under the tree in Meadows Street for clerks, shroffs and the cousins of mill managers, and keeps a little of most of them.',
  },
  // The Shanghai share market.
  'cn-benjamin': {
    scenario: CHINA, id: 'cn-benjamin', name: 'Benjamin and Potts', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'The old sharebrokers of the Settlement, who print a weekly list and believe it. They look at an account once a quarter.',
  },
  'cn-wang': {
    scenario: CHINA, id: 'cn-wang', name: 'Wang Ting-sun, comprador\'s cousin', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'His cousin is comprador to the Hongkong Bank and his uncle to the customs. He trades every day, and on every day there is something to hear.',
  },
  'cn-teahouse': {
    scenario: CHINA, id: 'cn-teahouse', name: 'Lu, of the tea house exchange', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 300,
    blurb: 'He deals in rubber scrip and Peking bonds at a table in a tea house on the Foochow Road, for clerks, singsong girls and off-duty policemen.',
    fails: { year: 1910, month: 7, recovers: 0.2, text: 'Lu of the tea house has gone home to Ningpo with the rubber scrip. His customers will be lucky to see a fifth of it.' },
  },
};

const SA_HOUSES: readonly BankHouse[] = blurbed([
  {
    id: 'sa-barings', name: 'Baring Brothers & Co.', said: 'Baring Brothers', city: 'London', capital: 9_000_000, deposits: 45_000_000, till: 0.16, sells: true,
    saved: 'The Bank of England and the City guarantee its bills, and it opens again as a company with limited liability and fewer partners.',
    blurb: 'It lent to Louisiana, to the Tsar and to the Duke of Wellington. Now it is in the drains of Buenos Aires and the bonds of a water company nobody will buy.',
    ventures: [{ name: 'the Buenos Ayres Water Supply and Drainage Company', from: at(1888, 1), until: at(1890, 11), part: 0.5, play: 0.25, worth: [[at(1888, 1), 1], [at(1889, 6), 0.9], [at(1890, 11), 0.55], [at(1895, 1), 0.7]] }],
  },
  {
    id: 'sa-rothschild', name: 'N. M. Rothschild & Sons', said: 'Rothschilds', city: 'London', capital: 14_000_000, deposits: 40_000_000, till: 0.3, sells: true,
    blurb: 'Lord Rothschild reads the Brazilian budget, and Rio reads Lord Rothschild\'s face.',
  },
  {
    id: 'sa-london-plate', name: 'London and River Plate Bank', said: 'the River Plate Bank', city: 'Buenos Aires', capital: 2_000_000, deposits: 9_000_000, till: 0.32, sells: true,
    blurb: 'It keeps gold in its vault when the government keeps paper, and its depositors know it.',
  },
  {
    id: 'sa-nacional', name: 'Banco Nacional', said: 'the Banco Nacional', city: 'Buenos Aires', capital: 6_000_000, deposits: 22_000_000, till: 0.12, ends: true,
    blurb: 'The government\'s bank, which has printed notes for the provinces and lent them to the government\'s friends to buy the government\'s land.',
    ventures: [{ name: 'loans to men in the government', from: at(1887, 1), until: at(1891, 3), part: 0.6, play: 0.25, worth: [[at(1887, 1), 1], [at(1889, 6), 0.85], [at(1891, 4), 0.35]] }],
  },
  {
    id: 'sa-provincia', name: 'Banco de la Provincia de Buenos Aires', said: 'the Provincial Bank', city: 'Buenos Aires', capital: 5_000_000, deposits: 20_000_000, till: 0.13,
    saved: 'The province sells it a moratorium, and it opens again fifteen years later as a company.',
    blurb: 'The oldest bank in the country, and the largest, and the most obliging to the province\'s governors.',
    ventures: [{ name: 'cédulas and land in the south of the province', from: at(1886, 1), until: at(1891, 3), part: 0.5, play: 0.22, worth: [[at(1886, 1), 1], [at(1889, 6), 0.8], [at(1891, 4), 0.4], [at(1900, 1), 0.6]] }],
  },
  {
    id: 'sa-tornquist', name: 'Ernesto Tornquist & Co.', said: 'Tornquist\'s house', city: 'Buenos Aires', capital: 1_200_000, deposits: 4_000_000, till: 0.3, sells: true, partner: 'tornquist',
    blurb: 'Sugar at Tucumán, meat at Campana, a land company in the south, and a seat at the President\'s table.',
  },
  {
    id: 'sa-republica', name: 'Banco da República', said: 'the Banco da República', city: 'Rio de Janeiro', capital: 4_000_000, deposits: 14_000_000, till: 0.12, from: at(1890, 12),
    saved: 'The Treasury takes it over, and it opens again as the Banco do Brasil.',
    blurb: 'Two banks of the Encilhamento joined together, with the right to print notes and a great many shares in companies that print nothing else.',
    ventures: [{ name: 'the paper companies of the Encilhamento', from: at(1891, 1), until: at(1900, 8), part: 0.5, play: 0.22, worth: [[at(1891, 1), 0.9], [at(1895, 1), 0.7], [at(1900, 9), 0.45], [at(1905, 1), 0.6]] }],
  },
  {
    id: 'sa-edwards', name: 'Banco de A. Edwards', said: 'the Edwards bank', city: 'Valparaíso', capital: 1_500_000, deposits: 5_000_000, till: 0.3, sells: true,
    blurb: 'The Edwards family keeps a bank, a newspaper and the opinion of Valparaíso, in that order.',
  },
  {
    id: 'sa-murrieta', name: 'C. de Murrieta & Co.', said: 'Murrietas', city: 'London', capital: 800_000, deposits: 4_000_000, till: 0.12, broker: true, ends: true,
  },
  {
    id: 'sa-bunge', name: 'Bunge & Born', said: 'Bunge and Born', city: 'Buenos Aires', capital: 900_000, deposits: 3_000_000, till: 0.28, broker: true,
  },
]);

const EU_HOUSES: readonly BankHouse[] = blurbed([
  {
    id: 'eu-rothschild', name: 'de Rothschild Frères', said: 'the Rothschilds', city: 'Paris', capital: 40_000_000, deposits: 70_000_000, till: 0.32, sells: true, partner: 'rothschild',
    blurb: 'Five houses and one family. Baron Alphonse lunches with ministers, and the ministers are glad of the lunch.',
  },
  {
    id: 'eu-credit-lyonnais', name: 'Crédit Lyonnais', said: 'the Crédit Lyonnais', city: 'Lyons and Paris', capital: 8_000_000, deposits: 40_000_000, till: 0.28, sells: true,
    blurb: 'Mr. Germain will have nothing to do with industry, which is slow, and a great deal to do with foreign governments, which are not.',
  },
  {
    id: 'eu-societe-generale', name: 'Société Générale', said: 'the Société Générale', city: 'Paris', capital: 9_000_000, deposits: 30_000_000, till: 0.26, sells: true,
    blurb: 'Founded by the ironmasters and the Talabots to bring France the joint stock bank, in a building that looks like the Bourse.',
  },
  {
    id: 'eu-credit-mobilier', name: 'Crédit Mobilier', said: 'the Crédit Mobilier', city: 'Paris', capital: 6_000_000, deposits: 14_000_000, till: 0.18,
    blurb: 'The Péreires\' bank, which built railroads across half of Europe and lost its way in the docks of Marseilles. It is someone else\'s bank now, and smaller.',
  },
  {
    id: 'eu-comptoir', name: 'Comptoir d\'Escompte de Paris', said: 'the Comptoir d\'Escompte', city: 'Paris', capital: 15_000_000, deposits: 50_000_000, till: 0.2, sells: true,
    saved: 'The Banque de France lends it a hundred and forty millions, and the other banks are made to guarantee half.',
    blurb: 'The discount house of the Second Empire, with branches in Shanghai and Melbourne. Its director talks to Monsieur Secrétan about copper.',
    ventures: [{ name: 'the copper syndicate of the Société des Métaux', from: at(1887, 10), until: at(1889, 2), part: 0.5, play: 0.25, worth: [[at(1887, 10), 1], [at(1888, 10), 0.95], [at(1889, 3), 0.5], [at(1891, 1), 0.65]] }],
  },
  {
    id: 'eu-paribas', name: 'Banque de Paris et des Pays-Bas', said: 'Paribas', city: 'Paris and Amsterdam', capital: 12_000_000, deposits: 25_000_000, till: 0.28, sells: true, from: at(1872, 1),
    blurb: 'Dutch money and Parisian manners, and a taste for the loans of governments that need introductions.',
  },
  {
    id: 'eu-union-generale', name: 'Union Générale', said: 'the Union Générale', city: 'Paris and Lyons', capital: 6_000_000, deposits: 25_000_000, till: 0.1, from: at(1878, 6), ends: true, partner: 'bontoux',
    blurb: 'It buys its own shares to keep the price up, which is very good for the price.',
    ventures: [{ name: 'its own shares, carried on credit', from: at(1879, 6), until: at(1882, 1), part: 0.6, play: 0.3, worth: [[at(1879, 6), 1], [at(1881, 12), 1.4], [at(1882, 1), 0.25]] }],
  },
  {
    id: 'eu-creditanstalt', name: 'Creditanstalt', said: 'the Creditanstalt', city: 'Vienna', capital: 18_000_000, deposits: 40_000_000, till: 0.24, sells: true,
    blurb: 'The Vienna Rothschilds\' bank, beside the Kärntnerstrasse, where the clerks wear swords on the Emperor\'s birthday.',
  },
  {
    id: 'eu-baubank', name: 'Allgemeine Baubank', said: 'the Building Bank', city: 'Vienna', capital: 3_000_000, deposits: 12_000_000, till: 0.09, ends: true,
    blurb: 'It buys building lots for the World\'s Fair and sells them to itself at a profit.',
    ventures: [{ name: 'lots on the Ringstrasse and around the Prater', from: at(1870, 1), until: at(1873, 4), part: 0.65, play: 0.3, worth: [[at(1870, 1), 1], [at(1873, 3), 1.3], [at(1873, 5), 0.2]] }],
  },
  {
    id: 'eu-bleichroder', name: 'S. Bleichröder', said: 'Bleichröder\'s house', city: 'Berlin', capital: 12_000_000, deposits: 25_000_000, till: 0.3, sells: true, partner: 'bleichroder',
    blurb: 'Prince Bismarck\'s banker, who looks after his money and sometimes after his foreign policy.',
  },
  {
    id: 'eu-baring', name: 'Baring Brothers & Co.', said: 'Baring Brothers', city: 'London', capital: 9_000_000, deposits: 45_000_000, till: 0.16, sells: true,
    saved: 'The Bank of England and the City guarantee its bills.',
    blurb: 'The sixth great power of Europe, said the Duc de Richelieu, and it has not forgotten it.',
    ventures: [{ name: 'Argentine bonds nobody will buy', from: at(1886, 1), until: at(1890, 11), part: 0.45, play: 0.22, worth: [[at(1886, 1), 1], [at(1889, 6), 0.9], [at(1890, 11), 0.55], [at(1895, 1), 0.7]] }],
  },
  {
    id: 'eu-camondo', name: 'I. Camondo & Co.', said: 'the Camondos', city: 'Paris', capital: 2_000_000, deposits: 6_000_000, till: 0.3, broker: true,
  },
  {
    id: 'eu-moreau', name: 'Moreau', said: 'Monsieur Moreau', city: 'the parquet', capital: 500_000, deposits: 2_500_000, till: 0.34, broker: true,
  },
]);

const RU_HOUSES: readonly BankHouse[] = blurbed([
  {
    id: 'ru-international', name: 'St. Petersburg International Commercial Bank', said: 'the International Bank', city: 'St. Petersburg', capital: 3_500_000, deposits: 12_000_000, till: 0.24, sells: true,
    blurb: 'On the Nevsky, with a German director, a Russian chairman, and a cousin at the Ministry of Finance.',
  },
  {
    id: 'ru-discount', name: 'St. Petersburg Discount and Loan Bank', said: 'the Discount Bank', city: 'St. Petersburg', capital: 2_500_000, deposits: 9_000_000, till: 0.22, sells: true,
    blurb: 'It discounts the concessionaires\' bills, and the concessionaires discount the government\'s.',
  },
  {
    id: 'ru-volga-kama', name: 'Volga-Kama Commercial Bank', said: 'the Volga-Kama Bank', city: 'St. Petersburg and Kazan', capital: 2_000_000, deposits: 8_000_000, till: 0.3, sells: true,
    blurb: 'Old Believer merchants from Kazan and Nizhny, who pay their clerks in roubles and their debts on the day.',
  },
  {
    id: 'ru-moscow-loan', name: 'Moscow Commercial Loan Bank', said: 'the Moscow Loan Bank', city: 'Moscow', capital: 1_500_000, deposits: 7_000_000, till: 0.12, ends: true,
    blurb: 'Moscow merchants\' money, which its director lends to a famous Prussian against his famous name.',
    ventures: [{ name: 'Dr. Strousberg', from: at(1871, 1), until: at(1875, 9), part: 0.55, play: 0.25, worth: [[at(1871, 1), 1], [at(1874, 1), 0.85], [at(1875, 10), 0.2]] }],
  },
  {
    id: 'ru-gunzburg', name: 'J. E. Günzburg', said: 'the house of Günzburg', city: 'St. Petersburg', capital: 3_000_000, deposits: 8_000_000, till: 0.18, ends: true,
    blurb: 'Baron Horace Günzburg\'s, which built the bank of Kiev and lends to the gold mines of the Lena.',
    ventures: [{ name: 'gold mines on the Lena and land in the south', from: at(1885, 1), until: at(1891, 12), part: 0.5, play: 0.22, worth: [[at(1885, 1), 1], [at(1890, 1), 0.85], [at(1892, 1), 0.45]] }],
  },
  {
    id: 'ru-handlowy', name: 'Bank Handlowy', said: 'the Warsaw Commercial Bank', city: 'Warsaw', capital: 2_000_000, deposits: 7_000_000, till: 0.3, sells: true, partner: 'kronenberg', from: at(1870, 6),
    blurb: 'Leopold Kronenberg\'s bank, with the tobacco, the sugar, and the Warsaw and Terespol behind it.',
  },
  {
    id: 'ru-azov-don', name: 'Azov-Don Commercial Bank', said: 'the Azov-Don Bank', city: 'Taganrog', capital: 1_200_000, deposits: 4_500_000, till: 0.22, sells: true, partner: 'polyakov', from: at(1871, 3),
    blurb: 'Mr. Polyakov\'s bank at Taganrog, for the grain of the Don and the bills of his railroads.',
  },
  {
    id: 'ru-mendelssohn', name: 'Mendelssohn & Co.', said: 'Mendelssohns', city: 'Berlin', capital: 10_000_000, deposits: 20_000_000, till: 0.32, sells: true, abroad: true,
    blurb: 'They keep the Russian government\'s account in Berlin, and are proud of it except in the months when they are not.',
  },
  {
    id: 'ru-zaks', name: 'Zaks & Co.', said: 'Zaks and Company', city: 'the Exchange', capital: 300_000, deposits: 1_800_000, till: 0.2, broker: true,
  },
  {
    id: 'ru-kokorin', name: 'Kokorin', said: 'Mr. Kokorin', city: 'the Exchange', capital: 250_000, deposits: 1_500_000, till: 0.34, broker: true,
  },
]);

const IN_HOUSES: readonly BankHouse[] = blurbed([
  {
    id: 'ind-bengal', name: 'Bank of Bengal', said: 'the Bank of Bengal', city: 'Calcutta', capital: 4_000_000, deposits: 16_000_000, till: 0.32, sells: true,
    blurb: 'The Government\'s bank in Calcutta, in a building with columns, where a Bengali clerk keeps every ledger and an Englishman signs it.',
  },
  {
    id: 'ind-bombay', name: 'Bank of Bombay', said: 'the Bank of Bombay', city: 'Bombay', capital: 2_000_000, deposits: 9_000_000, till: 0.3, sells: true,
    blurb: 'The second Bank of Bombay. The first lent on the share mania of 1865 and died of it.',
  },
  {
    id: 'ind-madras', name: 'Bank of Madras', said: 'the Bank of Madras', city: 'Madras', capital: 1_200_000, deposits: 5_000_000, till: 0.3, sells: true,
    blurb: 'It lends to the indigo planters and the agency houses of the coast, and does not hurry.',
  },
  {
    id: 'ind-chartered', name: 'Chartered Bank of India, Australia and China', said: 'the Chartered Bank', city: 'Bombay and Calcutta', capital: 3_000_000, deposits: 11_000_000, till: 0.26, sells: true,
    blurb: 'Exchange on London and Shanghai, and a very good idea of what silver will do.',
  },
  {
    id: 'ind-arbuthnot', name: 'Arbuthnot & Co.', said: 'Arbuthnots', city: 'Madras', capital: 600_000, deposits: 5_000_000, till: 0.1, ends: true, sells: true,
    blurb: 'A hundred years old, with half the savings of the Madras Presidency and a senior partner who is the Commissioner of the Mint.',
    ventures: [{ name: 'the Madras Electric Tramways and a hydraulic press company', from: at(1898, 1), until: at(1906, 9), part: 0.6, play: 0.22, worth: [[at(1898, 1), 1], [at(1903, 1), 0.75], [at(1906, 10), 0.25]] }],
  },
  {
    id: 'ind-allahabad', name: 'Allahabad Bank', said: 'the Allahabad Bank', city: 'Allahabad', capital: 400_000, deposits: 2_500_000, till: 0.25, sells: true,
    blurb: 'The bank of the North-Western Provinces, run from Allahabad by a board that meets in a bungalow.',
  },
  {
    id: 'ind-specie', name: 'Indian Specie Bank', said: 'the Indian Specie Bank', city: 'Bombay', capital: 700_000, deposits: 4_000_000, till: 0.12, from: at(1906, 1), ends: true,
    blurb: 'Mr. Chunilal Saraiya\'s bank, which buys silver on margin with its depositors\' money and has done very well out of it.',
    ventures: [{ name: 'silver bought forward in London', from: at(1909, 1), until: at(1913, 8), part: 0.6, play: 0.28, worth: [[at(1909, 1), 1], [at(1912, 6), 1.1], [at(1913, 9), 0.3]] }],
  },
  {
    id: 'ind-roychand', name: 'Premchand Roychand', said: 'Premchand Roychand', city: 'Dalal Street', capital: 500_000, deposits: 2_500_000, till: 0.2, broker: true, partner: 'roychand',
  },
  {
    id: 'ind-forbes', name: 'Forbes & Co.', said: 'Forbes and Company', city: 'Bombay', capital: 600_000, deposits: 2_500_000, till: 0.34, broker: true,
  },
]);

const CN_HOUSES: readonly BankHouse[] = blurbed([
  {
    id: 'cn-hsbc', name: 'Hongkong and Shanghai Banking Corporation', said: 'the Hongkong Bank', city: 'Shanghai', capital: 12_000_000, deposits: 70_000_000, till: 0.3, sells: true,
    blurb: 'It keeps the customs and the salt, lends to whoever is in Peking, and prints the dollars of Hongkong. Sir Ewen Cameron decides who gets credit and who does not.',
  },
  {
    id: 'cn-chartered', name: 'Chartered Bank of India, Australia and China', said: 'the Chartered Bank', city: 'Shanghai', capital: 6_000_000, deposits: 30_000_000, till: 0.28, sells: true,
    blurb: 'Exchange on London and Bombay, and an opinion on silver that is usually right.',
  },
  {
    id: 'cn-specie', name: 'Yokohama Specie Bank', said: 'the Specie Bank', city: 'Shanghai', capital: 6_000_000, deposits: 25_000_000, till: 0.24, sells: true,
    blurb: 'Tokyo\'s bank in China. It lends to Hanyehping and takes the ore.',
  },
  {
    id: 'cn-russo-chinese', name: 'Russo-Chinese Bank', said: 'the Russo-Asiatic Bank', city: 'Shanghai and Peking', capital: 8_000_000, deposits: 30_000_000, till: 0.18, sells: true, ends: true,
    blurb: 'Mr. Witte\'s bank, with French money, which built the Chinese Eastern and is waiting to see who owns it.',
    ventures: [{ name: 'the Chinese Eastern Railway and the roubles of the Whites', from: at(1917, 1), until: at(1926, 8), part: 0.55, play: 0.22, worth: [[at(1917, 1), 1], [at(1920, 1), 0.6], [at(1926, 9), 0.3]] }],
  },
  {
    id: 'cn-imperial', name: 'Imperial Bank of China', said: 'the Imperial Bank', city: 'Shanghai', capital: 3_000_000, deposits: 9_000_000, till: 0.24, sells: true, partner: 'sheng',
    blurb: 'The first Chinese bank on the foreign model, founded by Sheng Hsuan-huai with the Throne\'s leave and an Englishman to manage it.',
  },
  {
    id: 'cn-bank-of-china', name: 'Ta Ching Government Bank', said: 'the Government Bank', city: 'Peking and Shanghai', capital: 4_000_000, deposits: 18_000_000, till: 0.2, from: at(1905, 9),
    saved: 'Its Shanghai shareholders take over the branch and pay every note in silver, and Peking gives way.',
    blurb: 'The Board of Revenue\'s bank, which becomes the Bank of China after the Republic. It prints notes for whichever government asks.',
    ventures: [{ name: 'notes printed for Peking ministries', from: at(1913, 1), until: at(1916, 4), part: 0.45, play: 0.2, worth: [[at(1913, 1), 1], [at(1916, 5), 0.6], [at(1919, 1), 0.8]] }],
  },
  {
    id: 'cn-communications', name: 'Bank of Communications', said: 'the Bank of Communications', city: 'Peking and Shanghai', capital: 3_000_000, deposits: 14_000_000, till: 0.18, from: at(1908, 3), partner: 'liang',
    saved: 'Mr. Liang\'s friends in Peking find the silver, and the bank pays.',
    blurb: 'It holds the earnings of the government railroads, the posts and the telegraphs, and lends them back to the government.',
    ventures: [{ name: 'loans to the Peking cabinet', from: at(1913, 1), until: at(1916, 4), part: 0.5, play: 0.2, worth: [[at(1913, 1), 1], [at(1916, 5), 0.55], [at(1919, 1), 0.75]] }],
  },
  {
    id: 'cn-yuanfeng', name: 'Yuan Feng Jun', said: 'the Yuan Feng Jun', city: 'Shanghai', capital: 1_000_000, deposits: 8_000_000, till: 0.1, ends: true,
    blurb: 'The greatest of the native banks, with branches in twelve cities and the customs deposits of Shanghai. Its owner is a mandarin of the second rank.',
    ventures: [{ name: 'rubber scrip and the deposits of officials', from: at(1909, 10), until: at(1910, 9), part: 0.55, play: 0.25, worth: [[at(1909, 10), 1], [at(1910, 4), 1.2], [at(1910, 10), 0.25]] }],
  },
  {
    id: 'cn-cheng-yuan', name: 'Cheng Yuan', said: 'the Cheng Yuan bank', city: 'Shanghai', capital: 400_000, deposits: 3_000_000, till: 0.1, ends: true,
    blurb: 'A native bank on the Ningpo Road, which has lent all it has to men who are buying rubber with it.',
    ventures: [{ name: 'rubber scrip', from: at(1909, 10), until: at(1910, 6), part: 0.7, play: 0.3, worth: [[at(1909, 10), 1], [at(1910, 4), 1.4], [at(1910, 7), 0.15]] }],
  },
  {
    id: 'cn-benjamin', name: 'Benjamin & Potts', said: 'Benjamin and Potts', city: 'the Bund', capital: 300_000, deposits: 1_500_000, till: 0.3, broker: true,
  },
  {
    id: 'cn-wang', name: 'Wang Ting-sun', said: 'Mr. Wang', city: 'the Bund', capital: 200_000, deposits: 1_200_000, till: 0.2, broker: true,
  },
]);

export const WORLD_HOUSE_MARKETS: Record<string, HouseMarket> = {
  [SOUTH_AMERICA]: {
    money: 1.15, fresh: true, base: 1890, growth: 1.05, span: [0.5, 12],
    houses: SA_HOUSES,
    agents: {
      'sa-central-argentine': 'sa-london-plate', 'sa-great-southern': 'sa-barings', 'sa-western-argentine': 'sa-barings', 'sa-pacific-argentine': 'sa-murrieta', 'sa-santa-fe-colonies': 'sa-murrieta', 'sa-central-norte': 'sa-nacional',
      'sa-central-uruguay': 'sa-london-plate', 'sa-chilean-state': 'sa-edwards', 'sa-antofagasta-bolivia': 'sa-edwards', 'sa-peru-central': 'sa-rothschild', 'sa-peru-southern': 'sa-rothschild',
      'sa-central-brazil': 'sa-rothschild', 'sa-leopoldina': 'sa-republica', 'sa-sao-paulo-railway': 'sa-rothschild', 'sa-mogiana': 'sa-republica', 'sa-sorocabana': 'sa-republica',
    },
    carriers: { tornquist: 'sa-tornquist', casey: 'sa-provincia', clark: 'sa-barings', grace: 'sa-rothschild', arce: 'sa-edwards', mayrink: 'sa-republica', farquhar: 'sa-rothschild' },
    lead: ['sa-london-plate', 'sa-barings', 'sa-rothschild'], great: ['sa-rothschild', 'sa-london-plate', 'sa-barings'], greatFrom: 1_500_000,
    fell: {
      'sa-barings': { at: at(1890, 11), pays: 1, back: at(1891, 1) }, 'sa-murrieta': { at: at(1890, 12), pays: 0.6 }, 'sa-nacional': { at: at(1891, 4), pays: 0.4 }, 'sa-provincia': { at: at(1891, 4), pays: 0.7, back: at(1906, 1) },
      'sa-republica': { at: at(1900, 9), pays: 1, back: at(1901, 1) },
    },
    wild: ['cédulas on land in the south', 'a nitrate field nobody has dug', 'a port on the Paraná', 'a rubber estate on the Madeira', 'the bonds of a province with a band'],
  },
  [EUROPE]: {
    money: 0.8, fresh: true, base: 1870, growth: 1.03, span: [0.6, 8],
    houses: EU_HOUSES,
    agents: {
      'eu-nord': 'eu-rothschild', 'eu-plm': 'eu-societe-generale', 'eu-paris-orleans': 'eu-credit-lyonnais', 'eu-midi': 'eu-credit-mobilier', 'eu-norte': 'eu-credit-mobilier', 'eu-mza': 'eu-rothschild', 'eu-portuguese': 'eu-comptoir',
      'eu-sudbahn': 'eu-rothschild', 'eu-staatsbahn': 'eu-creditanstalt', 'eu-westbahn': 'eu-creditanstalt', 'eu-galician': 'eu-creditanstalt', 'eu-theiss': 'eu-creditanstalt', 'eu-upper-italian': 'eu-rothschild', 'eu-southern-italian': 'eu-credit-mobilier',
      'eu-oriental': 'eu-comptoir', 'eu-cologne-minden': 'eu-bleichroder', 'eu-berlin-hamburg': 'eu-bleichroder', 'eu-north-western': 'eu-baring', 'eu-great-western': 'eu-baring',
    },
    carriers: { rothschild: 'eu-rothschild', pereire: 'eu-credit-mobilier', talabot: 'eu-societe-generale', hirsch: 'eu-comptoir', bastogi: 'eu-credit-lyonnais', moon: 'eu-baring', bontoux: 'eu-union-generale', bleichroder: 'eu-bleichroder' },
    lead: ['eu-societe-generale', 'eu-credit-lyonnais', 'eu-rothschild'], great: ['eu-rothschild', 'eu-credit-lyonnais', 'eu-societe-generale'], greatFrom: 2_000_000,
    fell: {
      'eu-baubank': { at: at(1873, 5), pays: 0.2 }, 'eu-union-generale': { at: at(1882, 1), pays: 0.3 }, 'eu-comptoir': { at: at(1889, 3), pays: 1, back: at(1889, 5) }, 'eu-baring': { at: at(1890, 11), pays: 1, back: at(1891, 1) },
    },
    wild: ['a railroad for a Balkan prince', 'building lots outside Vienna', 'the Khedive\'s bills', 'a copper syndicate', 'a canal through an isthmus'],
  },
  [RUSSIA]: {
    money: 1.2, fresh: true, base: 1870, growth: 1.05, span: [0.5, 12],
    houses: RU_HOUSES,
    agents: {
      'ru-kozlov-voronezh': 'ru-azov-don', 'ru-kursk-azov': 'ru-azov-don', 'ru-ryazan-kozlov': 'ru-discount', 'ru-kursk-kiev': 'ru-discount', 'ru-moscow-ryazan': 'ru-discount', 'ru-kiev-brest': 'ru-international',
      'ru-warsaw-terespol': 'ru-handlowy', 'ru-warsaw-vienna': 'ru-handlowy', 'ru-yaroslavl-railway': 'ru-volga-kama', 'ru-moscow-nizhny': 'ru-volga-kama', 'ru-riga-dunaburg': 'ru-mendelssohn', 'ru-baltic': 'ru-international', 'ru-petersburg-warsaw': 'ru-international',
    },
    carriers: { polyakov: 'ru-azov-don', derviz: 'ru-discount', vonmeck: 'ru-discount', bloch: 'ru-international', kronenberg: 'ru-handlowy', mamontov: 'ru-volga-kama', gubonin: 'ru-moscow-loan' },
    lead: ['ru-international', 'ru-discount'], great: ['ru-international', 'ru-discount', 'ru-volga-kama'], greatFrom: 1_500_000,
    fell: { 'ru-moscow-loan': { at: at(1875, 10), pays: 0.3 }, 'ru-gunzburg': { at: at(1892, 1), pays: 0.8 } },
    wild: ['a gold mine on the Lena', 'a concession nobody has surveyed', 'land on the Black Sea', 'a sugar works in Kiev', 'oil land at Baku'],
  },
  [INDIA]: {
    money: 1.1, fresh: true, base: 1880, growth: 1.04, span: [0.5, 8],
    houses: IN_HOUSES,
    agents: {
      'in-east-indian': 'ind-bengal', 'in-eastern-bengal': 'ind-bengal', 'in-oudh-rohilkhand': 'ind-allahabad', 'in-great-indian-peninsula': 'ind-bombay', 'in-bombay-baroda': 'ind-bombay', 'in-madras-railway': 'ind-madras',
      'in-south-indian': 'ind-arbuthnot', 'in-sind-punjab-delhi': 'ind-chartered', 'in-rajputana-malwa': 'ind-bombay',
    },
    carriers: { tata: 'ind-bombay', petit: 'ind-bombay', roychand: 'ind-roychand', sassoon: 'ind-chartered', mookerjee: 'ind-bengal', dorabji: 'ind-bombay' },
    lead: ['ind-bengal', 'ind-bombay'], great: ['ind-bengal', 'ind-bombay', 'ind-madras'], greatFrom: 1_000_000,
    fell: { 'ind-arbuthnot': { at: at(1906, 10), pays: 0.3 }, 'ind-specie': { at: at(1913, 9), pays: 0.5 } },
    wild: ['a mill that has not been built', 'silver bought forward', 'a tramway in Madras', 'a coal field in the jungle', 'jute bought at the top'],
  },
  [CHINA]: {
    money: 1.3, fresh: true, base: 1905, growth: 1.04, span: [0.5, 8],
    houses: CN_HOUSES,
    agents: {
      'cn-north-china': 'cn-hsbc', 'cn-peking-hankow': 'cn-russo-chinese', 'cn-shanghai-nanking': 'cn-hsbc', 'cn-south-manchuria': 'cn-specie', 'cn-chinese-eastern': 'cn-russo-chinese', 'cn-pienlo': 'cn-russo-chinese',
      'cn-pingsiang-railway': 'cn-imperial', 'cn-canton-samshui': 'cn-chartered', 'cn-seoul-fusan': 'cn-specie', 'cn-seoul-wiju': 'cn-specie',
    },
    carriers: { sheng: 'cn-imperial', liang: 'cn-communications', keswick: 'cn-hsbc', zhang: 'cn-bank-of-china', yu: 'cn-imperial', rong: 'cn-bank-of-china', 'goto-shinpei': 'cn-specie' },
    lead: ['cn-hsbc', 'cn-imperial'], great: ['cn-hsbc', 'cn-chartered', 'cn-specie'], greatFrom: 1_500_000,
    fell: {
      'cn-cheng-yuan': { at: at(1910, 7), pays: 0.2 }, 'cn-yuanfeng': { at: at(1910, 10), pays: 0.3 }, 'cn-bank-of-china': { at: at(1916, 5), pays: 1, back: at(1916, 7) },
      'cn-communications': { at: at(1916, 5), pays: 1, back: at(1917, 1) }, 'cn-russo-chinese': { at: at(1926, 9), pays: 0.3 },
    },
    wild: ['rubber scrip', 'a cotton mill in Wusih', 'land outside the Settlement', 'the bonds of a Peking ministry', 'a mine pledged twice'],
  },
};

type Fell = (id: string) => boolean;

/** A broker's house keeps its broker's description. */
function blurbed(list: (Omit<BankHouse, 'blurb'> & { blurb?: string })[]): readonly BankHouse[] {
  return list.map((h) => ({ ...h, blurb: h.blurb ?? (WORLD_BROKERS as Record<string, BrokerHouse | undefined>)[h.id]?.blurb ?? '' }));
}

/** The days history had down for the houses of each map. The shape is houseDays.ts's. */
export const WORLD_HOUSE_DAYS: Record<string, HouseDay> = {
  'sa-baring': {
    scenario: SOUTH_AMERICA, at: at(1890, 11), houses: ['sa-barings', 'sa-murrieta'], asks: [0.2, 0.36], hard: { market: 0.82, economy: 0.07, crunch: 14, trend: [0.86, 0.85, 30] , spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('sa-barings') ? 'Baring Brothers cannot meet its bills in London. The Bank of England has gone round the City with a list, and the house is guaranteed, but it will lend to the River Plate no more.' : 'There is talk in London about Baring Brothers, and in Buenos Aires about nothing else. The house meets its bills on Saturday with an hour to spare.'}${fell('sa-murrieta') ? ' Murrietas have stopped.' : ''}${others} Nobody will lend on an Argentine railroad for years. Gold is at three hundred at the Bolsa.`,
  },
  'sa-banks-1891': {
    scenario: SOUTH_AMERICA, at: at(1891, 4), houses: ['sa-nacional', 'sa-provincia'], asks: [0.22, 0.4], hard: { market: 0.88, economy: 0.05, crunch: 10, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('sa-nacional') && fell('sa-provincia') ? 'The Banco Nacional and the Provincial Bank have both shut their doors. Their notes are still money, because the law says so, and nothing else they have is.' : fell('sa-nacional') ? 'The Banco Nacional has shut its doors. The Provincial Bank pays, with a crowd in the calle San Martín.' : fell('sa-provincia') ? 'The Provincial Bank has shut its doors. The Banco Nacional pays with notes it has printed this morning.' : 'There are crowds at the Banco Nacional and the Provincial Bank, and both have paid. Nobody believes it will last.'}${others} A new national bank is promised, which is to say a new set of notes.`,
  },
  'sa-republica-1900': {
    scenario: SOUTH_AMERICA, at: at(1900, 9), houses: ['sa-republica'], asks: [0.18, 0.34], hard: { market: 0.92, crunch: 6, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('sa-republica') ? 'The Banco da República has suspended payment in Rio. The Treasury will take it over.' : 'There is a run on the Banco da República in Rio. The Treasury sends over a cart of notes, and it pays.'}${others} Mr. Campos Sales\'s austerity has found its first victim, and promises it will not be the last.`,
  },
  'eu-krach': {
    scenario: EUROPE, at: at(1873, 5), houses: ['eu-baubank'], asks: [0.22, 0.38], hard: { market: 0.8, economy: 0.05, crunch: 10, trend: [0.9, 0.88, 36] , spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `Black Friday in Vienna. The World\'s Fair has been open a week and the Exchange is shut. ${fell('eu-baubank') ? 'The Building Bank has gone, and a hundred and twenty companies with it.' : 'The Building Bank has been carried by the Creditanstalt through the night, and a hundred companies have not.'}${others} There are suicides in the Prater and the depression has begun, and will last until 1879.`,
  },
  'eu-union-generale': {
    scenario: EUROPE, at: at(1882, 1), houses: ['eu-union-generale'], asks: [0.24, 0.4], hard: { market: 0.82, economy: 0.03, crunch: 8, trend: [0.95, 0.9, 30] , spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('eu-union-generale') ? 'The Union Générale has suspended payment. Monsieur Bontoux is arrested in his house. He says it is the Jews and the Protestants, and the Catholic families of Lyons have lost everything.' : 'There is a run on the Union Générale, and Monsieur Bontoux has met it out of his own pocket. The shares are at a third of what they were in December.'}${others} The Lyons exchange is shut and the Paris settlement is put off for a fortnight.`,
  },
  'eu-comptoir': {
    scenario: EUROPE, at: at(1889, 3), houses: ['eu-comptoir'], asks: [0.2, 0.36], hard: { market: 0.92, crunch: 5, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('eu-comptoir') ? 'The copper syndicate has broken, and the director of the Comptoir d\'Escompte has shot himself in his office. The bank has shut.' : 'The copper syndicate has broken and its director has shot himself, and there is a crowd at the Comptoir d\'Escompte. It pays.'}${others} The Banque de France has put a hundred and forty millions behind it, and made the other banks guarantee half.`,
  },
  'eu-baring': {
    scenario: EUROPE, at: at(1890, 11), houses: ['eu-baring'], asks: [0.18, 0.34], hard: { market: 0.92, economy: 0.02, crunch: 5, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('eu-baring') ? 'Baring Brothers cannot meet its bills. The Bank of England borrows three millions in gold from the Banque de France and puts its name behind the house, and the City holds.' : 'Buenos Aires has stopped paying, and there is talk in London about Baring Brothers. The house meets its bills with an hour to spare.'}${others}`,
  },
  'ru-moscow-loan': {
    scenario: RUSSIA, at: at(1875, 10), houses: ['ru-moscow-loan'], asks: [0.22, 0.38], hard: { market: 0.88, economy: 0.03, crunch: 8, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('ru-moscow-loan') ? 'The Moscow Commercial Loan Bank has shut. Dr. Strousberg owed it seven millions, and is arrested in Moscow.' : 'There is a crowd at the Moscow Commercial Loan Bank. It pays, and Dr. Strousberg is arrested all the same.'}${others} The Moscow merchants say they will never trust a Prussian again, and keep their money in the Old Believers\' chests.`,
  },
  'ru-gunzburg': {
    scenario: RUSSIA, at: at(1892, 1), houses: ['ru-gunzburg'], asks: [0.18, 0.34], hard: { market: 0.94, crunch: 4, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('ru-gunzburg') ? 'The house of Günzburg has stopped payment, after the famine, the Lena and the gold mines. The State Bank takes its affairs in hand so that the Baron may pay everyone in time.' : 'The house of Günzburg is said to be in trouble after the famine. The State Bank sends a man round, and it pays.'}${others}`,
  },
  'ind-arbuthnot': {
    scenario: INDIA, at: at(1906, 10), houses: ['ind-arbuthnot'], asks: [0.22, 0.38], hard: { market: 0.94, crunch: 5, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('ind-arbuthnot') ? 'Arbuthnot and Company of Madras has shut its doors. The senior partner had lent its depositors\' money to his own tramways, and is arrested on the steamer from London. The savings of the Presidency are gone.' : 'There is a run on Arbuthnot and Company in Madras, and it pays. The senior partner has gone to London to see about the tramways.'}${others}`,
  },
  'ind-specie': {
    scenario: INDIA, at: at(1913, 9), houses: ['ind-specie'], asks: [0.22, 0.38], hard: { market: 0.9, crunch: 6, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('ind-specie') ? 'The Indian Specie Bank has stopped. Mr. Saraiya had bought silver in London that he could not pay for, and his depositors are in the street.' : 'There is a crowd at the Indian Specie Bank. Mr. Saraiya has sold his silver at a loss, and pays.'}${others} The People\'s Bank of Lahore has shut too, and the Bombay papers say Indians will not trust an Indian bank again.`,
  },
  'cn-rubber': {
    scenario: CHINA, at: at(1910, 7), houses: ['cn-cheng-yuan'], asks: [0.22, 0.4], hard: { market: 0.85, economy: 0.03, crunch: 8, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('cn-cheng-yuan') ? 'The Cheng Yuan bank has shut its doors, and two native banks with it. They had lent everything on rubber scrip.' : 'There is a run on the Cheng Yuan bank on the Ningpo Road. Its owner has pawned his wife\'s jewels and pays.'}${others} The Taotai has borrowed three and a half million taels from the foreign banks to keep the native ones open.`,
  },
  'cn-yuanfeng': {
    scenario: CHINA, at: at(1910, 10), houses: ['cn-yuanfeng'], asks: [0.22, 0.38], hard: { market: 0.88, economy: 0.03, crunch: 8, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('cn-yuanfeng') ? 'The Yuan Feng Jun has shut, with the customs deposits of Shanghai inside and branches in twelve cities.' : 'There is a run on the Yuan Feng Jun. The customs take their deposits out, and it pays the rest.'}${others} Peking blames the Taotai and the Taotai blames rubber.`,
  },
  'cn-1916': {
    scenario: CHINA, at: at(1916, 5), houses: ['cn-bank-of-china', 'cn-communications'], asks: [0.2, 0.36], hard: { market: 0.9, crunch: 6, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `Peking has ordered the Bank of China and the Bank of Communications to stop paying silver for their notes. ${fell('cn-bank-of-china') ? 'The Bank of China has shut its doors in Shanghai.' : 'The Bank of China\'s Shanghai branch refuses the order and pays every note in silver.'} ${fell('cn-communications') ? 'The Bank of Communications has shut.' : 'The Bank of Communications pays too, slowly.'}${others}`,
  },
  'cn-russo-asiatic': {
    scenario: CHINA, at: at(1926, 9), houses: ['cn-russo-chinese'], asks: [0.2, 0.36], hard: { market: 0.95, crunch: 4, spent: true }, kind: 'event', panic: true,
    text: (fell: Fell, others: string) => `${fell('cn-russo-chinese') ? 'The Russo-Asiatic Bank has shut its doors in Paris, and its branches in China with them. Its Russians had nowhere else to go.' : 'There is talk in Shanghai about the Russo-Asiatic Bank. It pays, with French money.'}${others}`,
  },
};
