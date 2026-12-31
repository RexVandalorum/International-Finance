import type { Baron, Railroad, RailScenario } from '../types';
import { GERMAN_TOWNS } from './germanTowns';

// Germany before there was one, from January 1844.
//
// Thirty-nine governments, and some twelve hundred miles of railroad in twenty
// pieces, most of which stop at a border. In the west and in Prussia private
// companies build under concessions. In Baden, Hanover, Brunswick, Bavaria and
// Württemberg the state builds for itself, and no one can buy a share.
//
// The books are kept in Prussian thalers, and the screen shows them in marks,
// three to the thaler, as they were written after 1873. Mileages follow the
// lines as they ran. Capital is approximate, chosen to show each company's
// size against the others.

const M = 1_000_000;

/** The kings and grand dukes who build for themselves, by the name of the state on the map. */
const STATES: Railroad[] = [
  {
    id: 'brunswick-state', name: 'Brunswick State Railway', short: 'Brunswick State', gauge: 'standard', chartered: 1838, control: 'The Duchy of Brunswick', crown: 'Brunswick',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.75,
    segments: [{ from: 'brunswick', to: 'halberstadt', miles: 45, stops: ['Wolfenbüttel'] }],
    blurb: 'The first state railroad in Germany, opened in 1838. It runs from Brunswick by Wolfenbüttel toward Magdeburg.',
  },
  {
    id: 'baden-state', name: 'Grand Duchy of Baden State Railways', short: 'Baden State', gauge: 'broad', chartered: 1838, control: 'The Grand Duchy of Baden', crown: 'Baden',
    stock: 6 * M, bonds: 0, insiders: 1, condition: 0.8,
    segments: [{ from: 'mannheim', to: 'heidelberg', miles: 12 }, { from: 'heidelberg', to: 'karlsruhe', miles: 34 }],
    blurb: 'Baden builds up the Rhine valley to Basel on a gauge of five foot three that no neighbor uses.',
  },
  {
    id: 'hanover-state', name: 'Royal Hanoverian State Railways', short: 'Hanover State', gauge: 'standard', chartered: 1842, control: 'The Kingdom of Hanover', crown: 'Hanover',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The King of Hanover will have no private railroads. His own is being built from Hanover toward Brunswick.',
  },
  {
    id: 'bavaria-state', name: 'Royal Bavarian State Railways', short: 'Bavaria State', gauge: 'standard', chartered: 1837, control: 'The Kingdom of Bavaria', crown: 'Bavaria',
    stock: 5 * M, bonds: 0, insiders: 1, condition: 0.75,
    segments: [{ from: 'munich', to: 'augsburg', miles: 38 }],
    blurb: 'Bavaria is buying the Munich and Augsburg and building its own line from the Saxon border to Lake Constance.',
  },
  {
    id: 'wurttemberg-state', name: 'Royal Württemberg State Railways', short: 'Württemberg State', gauge: 'standard', chartered: 1843, control: 'The Kingdom of Württemberg', crown: 'Württemberg',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'An act of April 1843 orders a state line from Heilbronn by Stuttgart and Ulm to Lake Constance, over the Swabian Alb.',
  },
  {
    id: 'saxony-state', name: 'Royal Saxon State Railways', short: 'Saxony State', gauge: 'standard', chartered: 1844, control: 'The Kingdom of Saxony', crown: 'Saxony',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'Saxony leaves its railroads to private companies, and takes them up when they run out of money.',
  },
  {
    id: 'main-neckar', name: 'Main-Neckar Railway', short: 'Main-Neckar', gauge: 'standard', chartered: 1843, control: 'Baden, Hesse-Darmstadt and Frankfurt', crown: 'Hesse-Darmstadt',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'Three governments have agreed to build one railroad between them, from Frankfurt by Darmstadt to Heidelberg.',
  },
  {
    id: 'main-weser', name: 'Main-Weser Railway', short: 'Main-Weser', gauge: 'standard', chartered: 1845, control: 'Electoral Hesse, Hesse-Darmstadt and Frankfurt', crown: 'Hesse-Kassel',
    stock: 4 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'A state line from Frankfurt up the Lahn to Kassel, talked of by three governments that do not trust each other.',
  },
  {
    id: 'nassau-state', name: 'Ducal Nassau State Railway', short: 'Nassau State', gauge: 'standard', chartered: 1857, control: 'The Duke of Nassau', crown: 'Nassau',
    stock: 3 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The Duke would like a railroad down the right bank of the Rhine and up the Lahn, past his spas and his iron. Two companies have tried it and stopped.',
  },
  {
    id: 'prussian-eastern', name: 'Prussian Eastern Railway', short: 'Prussian Eastern', gauge: 'standard', chartered: 1842, control: 'The Kingdom of Prussia', crown: 'Prussia',
    stock: 8 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The King wants a railroad from Berlin to Königsberg. No private company will build through three hundred miles of rye and sand, and he may not borrow without a parliament.',
  },
  {
    id: 'prussian-western', name: 'Royal Westphalian and Saarbrücken Railways', short: 'Prussian Western', gauge: 'standard', chartered: 1848, control: 'The Kingdom of Prussia', crown: 'Prussia',
    stock: 5 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The state lines Prussia builds in Westphalia and on the Saar, where private money has failed.',
  },
];

/** The far ends of other countries' lines. */
const FOREIGN: Railroad[] = [
  {
    id: 'belgian-state', name: 'Belgian State Railways', short: 'Belgian State', gauge: 'standard', chartered: 1834, control: 'The Kingdom of Belgium', crown: 'Belgium', foreign: true,
    stock: 6 * M, bonds: 0, insiders: 1, condition: 0.85,
    segments: [{ from: 'antwerp', to: 'aachen', miles: 95 }],
    blurb: 'The Iron Rhine, from Antwerp by Liège to the Prussian border. It takes the Rhine trade to the sea without a Dutch toll.',
  },
  {
    id: 'alsace', name: 'Strasbourg and Basel Railway', short: 'Strasbourg & Basel', gauge: 'standard', chartered: 1838, control: 'Nicolas Koechlin and Brothers of Mulhouse', crown: 'France', foreign: true,
    stock: 8 * M, bonds: 0, insiders: 1, condition: 0.8,
    segments: [{ from: 'strasbourg', to: 'mulhouse', miles: 67 }, { from: 'mulhouse', to: 'basel', miles: 20 }],
    blurb: 'The cotton spinners of Mulhouse built it, on the French bank of the Rhine, opposite Baden.',
  },
  {
    id: 'french-eastern', name: 'Eastern Railway of France', short: 'French Eastern', gauge: 'standard', chartered: 1845, control: 'Paris bankers, under a French concession', crown: 'France', foreign: true,
    stock: 12 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The French line from Paris to the Rhine at Strasbourg and to the Saar coal field.',
  },
  {
    id: 'austrian-northern', name: 'Emperor Ferdinand\'s Northern Railway', short: 'Emperor Ferdinand\'s', gauge: 'standard', chartered: 1836, control: 'Salomon Rothschild of Vienna', crown: 'Austria', foreign: true,
    stock: 12 * M, bonds: 0, insiders: 1, condition: 0.8, segments: [],
    blurb: 'Rothschild\'s line from Vienna through Moravia, which means to meet the Silesian roads at the border.',
  },
  {
    id: 'austrian-state', name: 'Austrian Northern State Railway', short: 'Austrian State', gauge: 'standard', chartered: 1842, control: 'The Empire of Austria', crown: 'Austria', foreign: true,
    stock: 10 * M, bonds: 0, insiders: 1, condition: 0.85, segments: [],
    blurb: 'The Austrian government\'s own line to Prague, and down the Elbe to the Saxon border.',
  },
  {
    id: 'warsaw-vienna', name: 'Warsaw and Vienna Railway', short: 'Warsaw & Vienna', gauge: 'standard', chartered: 1839, control: 'The Czar\'s treasury in Warsaw', crown: 'Russian Poland', foreign: true,
    stock: 8 * M, bonds: 0, insiders: 1, condition: 0.75, segments: [],
    blurb: 'The first company failed in 1842. The Czar\'s government in Warsaw is finishing the line to the Silesian border.',
  },
  {
    id: 'dutch-rhenish', name: 'Dutch Rhenish Railway', short: 'Dutch Rhenish', gauge: 'standard', chartered: 1845, control: 'English and Dutch shareholders', crown: 'Netherlands', foreign: true,
    stock: 7 * M, bonds: 0, insiders: 1, condition: 0.8, segments: [],
    blurb: 'Amsterdam\'s answer to the Iron Rhine, by Utrecht and Arnhem to the Prussian border.',
  },
];

const PRIVATE: Railroad[] = [
  // The West.
  {
    id: 'rhenish', name: 'Rhenish Railway', short: 'Rhenish', gauge: 'standard', chartered: 1837, control: 'Gustav Mevissen of Cologne', baron: 'mevissen',
    stock: 5.5 * M, bonds: 3 * M, insiders: 0.22, condition: 0.75, costFactor: 1.05,
    segments: [{ from: 'cologne', to: 'aachen', miles: 44, double: true, stops: ['Düren'] }],
    blurb: 'The first railroad over a German border, open to Belgium since October 1843. The Belgian state owns a part of it. The tunnels at Königsdorf and the incline at Aachen cost far more than anyone told the shareholders.',
  },
  {
    id: 'bonn-cologne', name: 'Bonn and Cologne Railway', short: 'Bonn & Cologne', gauge: 'standard', chartered: 1841, control: 'A Bonn board',
    stock: 0.9 * M, bonds: 0, insiders: 0.15, condition: 0.85,
    segments: [{ from: 'cologne', to: 'bonn', miles: 18 }],
    blurb: 'Eighteen easy miles up the Rhine, opening for students and steamboat travelers in February 1844.',
  },
  {
    id: 'dusseldorf-elberfeld', name: 'Düsseldorf and Elberfeld Railway', short: 'Düsseldorf & Elberfeld', gauge: 'standard', chartered: 1835, control: 'A Düsseldorf board',
    stock: 1.1 * M, bonds: 0.8 * M, insiders: 0.12, condition: 0.65, costFactor: 1,
    segments: [{ from: 'dusseldorf', to: 'elberfeld', miles: 17 }],
    blurb: 'The first steam railroad in western Germany. Trains are hauled up the hill at Hochdahl by a rope over a wheel, with another train coming down.',
  },
  {
    id: 'cologne-minden', name: 'Cologne and Minden Railway', short: 'Cologne-Minden', gauge: 'standard', chartered: 1843, control: 'David Hansemann and the Cologne bankers', baron: 'hansemann',
    stock: 13 * M, bonds: 0, insiders: 0.2, condition: 1, segments: [],
    blurb: 'Conceded on December 18, 1843, to run from Cologne through the coal of the Ruhr to Minden and the way to Berlin. The King of Prussia takes a seventh of the stock and guarantees the interest.',
  },
  {
    id: 'bergisch-markisch', name: 'Bergisch-Märkisch Railway', short: 'Bergisch-Märkisch', gauge: 'standard', chartered: 1843, control: 'Friedrich Harkort and the Elberfeld merchants', baron: 'harkort',
    stock: 4 * M, bonds: 0, insiders: 0.2, condition: 1, segments: [], costFactor: 1.08,
    blurb: 'Founded at Elberfeld in October 1843, to run through the hills by Hagen to Dortmund, and take the Ruhr\'s coal from behind.',
  },
  // The Main and the Palatinate.
  {
    id: 'taunus', name: 'Taunus Railway', short: 'Taunus', gauge: 'standard', chartered: 1838, control: 'Frankfurt bankers, the Rothschilds among them',
    stock: 1.7 * M, bonds: 0, insiders: 0.25, condition: 0.75,
    segments: [{ from: 'frankfurt', to: 'wiesbaden', miles: 27, stops: ['Höchst', 'Kastel'] }],
    blurb: 'Frankfurt to Kastel, opposite Mainz, and the baths at Wiesbaden. Small and busy, and it pays well.',
  },
  {
    id: 'palatine-ludwigs', name: 'Palatine Ludwig Railway', short: 'Palatine Ludwig', gauge: 'standard', chartered: 1838, control: 'A Speyer board',
    stock: 4.5 * M, bonds: 0, insiders: 0.12, condition: 1, segments: [],
    blurb: 'A Bavarian concession to bring Saar coal down to the Rhine at Ludwigshafen. The engineer, Paul Camille von Denis, says it can be done.',
  },
  // Saxony and the middle.
  {
    id: 'leipzig-dresden', name: 'Leipzig and Dresden Railway', short: 'Leipzig & Dresden', gauge: 'standard', chartered: 1835, control: 'Gustav Harkort and the Leipzig merchants',
    stock: 4.5 * M, bonds: 2 * M, insiders: 0.15, condition: 0.7,
    segments: [{ from: 'leipzig', to: 'riesa', miles: 41, double: true }, { from: 'riesa', to: 'dresden', miles: 31, double: true }],
    blurb: 'Friedrich List\'s idea, and the first long railroad in Germany. Open since 1839, with a tunnel at Oberau that people came from Berlin to see.',
  },
  {
    id: 'magdeburg-leipzig', name: 'Magdeburg, Köthen, Halle and Leipzig Railway', short: 'Magdeburg-Leipzig', gauge: 'standard', chartered: 1837, control: 'Mayor Francke and the merchants of Magdeburg',
    stock: 2.3 * M, bonds: 2 * M, insiders: 0.18, condition: 0.75,
    segments: [{ from: 'magdeburg', to: 'kothen', miles: 31 }, { from: 'kothen', to: 'halle', miles: 22 }, { from: 'halle', to: 'leipzig', miles: 21 }],
    blurb: 'It crosses Prussia, Anhalt and Saxony in seventy-four miles, and is the richest railroad in Germany.',
  },
  {
    id: 'magdeburg-halberstadt', name: 'Magdeburg and Halberstadt Railway', short: 'Magdeburg-Halberstadt', gauge: 'standard', chartered: 1841, control: 'A Magdeburg board',
    stock: 1.7 * M, bonds: 0.6 * M, insiders: 0.15, condition: 0.85,
    segments: [{ from: 'magdeburg', to: 'halberstadt', miles: 36, stops: ['Oschersleben'] }],
    blurb: 'Open since July 1843, through beet fields, to meet the Duke of Brunswick\'s line.',
  },
  {
    id: 'thuringian', name: 'Thuringian Railway', short: 'Thuringian', gauge: 'standard', chartered: 1844, control: 'The Prussian crown and the Thuringian duchies',
    stock: 9 * M, bonds: 0, insiders: 0.25, condition: 1, segments: [],
    blurb: 'Halle to Weimar, Erfurt, Gotha and Eisenach, on the middle road from Berlin to Frankfurt. The dukes and the King of Prussia have agreed to take a quarter of the stock.',
  },
  {
    id: 'saxon-bavarian', name: 'Saxon-Bavarian Railway', short: 'Saxon-Bavarian', gauge: 'standard', chartered: 1841, control: 'A Leipzig board',
    stock: 6 * M, bonds: 0, insiders: 0.12, condition: 0.85, costFactor: 1.1, segments: [],
    blurb: 'Leipzig to Hof, over the deep valleys of the Vogtland. Trains run as far as Altenburg. No one has yet said how a railroad is to cross the Göltzsch.',
  },
  {
    id: 'saxon-silesian', name: 'Saxon-Silesian Railway', short: 'Saxon-Silesian', gauge: 'standard', chartered: 1843, control: 'A Dresden board',
    stock: 4 * M, bonds: 0, insiders: 0.12, condition: 1, segments: [],
    blurb: 'Dresden to Bautzen and Görlitz, to meet the road from Berlin to Breslau.',
  },
  {
    id: 'chemnitz-riesa', name: 'Chemnitz and Riesa Railway', short: 'Chemnitz & Riesa', gauge: 'standard', chartered: 1845, control: 'The spinners of Chemnitz',
    stock: 4 * M, bonds: 0, insiders: 0.12, condition: 1, segments: [], costFactor: 1.1,
    blurb: 'The mill owners of Chemnitz want a railroad down to the Elbe, and have subscribed for it twice over.',
  },
  // Berlin and the North.
  {
    id: 'berlin-potsdam', name: 'Berlin, Potsdam and Magdeburg Railway', short: 'Berlin-Potsdam', gauge: 'standard', chartered: 1837, control: 'August Crelle and a Berlin board',
    stock: 1 * M, bonds: 0.4 * M, insiders: 0.15, condition: 0.7,
    segments: [{ from: 'berlin', to: 'potsdam', miles: 16, double: true }],
    blurb: 'The first railroad in Prussia, sixteen miles to the palaces. It carries courtiers and Sunday crowds, and needs Magdeburg to be worth anything.',
  },
  {
    id: 'berlin-anhalt', name: 'Berlin and Anhalt Railway', short: 'Berlin-Anhalt', gauge: 'standard', chartered: 1839, control: 'A Berlin board',
    stock: 3.5 * M, bonds: 1.5 * M, insiders: 0.15, condition: 0.78,
    segments: [{ from: 'berlin', to: 'wittenberg', miles: 59 }, { from: 'wittenberg', to: 'dessau', miles: 22 }, { from: 'dessau', to: 'kothen', miles: 13 }],
    blurb: 'Berlin\'s way to Leipzig, Dresden and the south, by a corner at Köthen that adds an hour.',
  },
  {
    id: 'berlin-stettin', name: 'Berlin and Stettin Railway', short: 'Berlin-Stettin', gauge: 'standard', chartered: 1840, control: 'The Stettin merchants',
    stock: 3.8 * M, bonds: 0.5 * M, insiders: 0.18, condition: 0.85,
    segments: [{ from: 'berlin', to: 'stettin', miles: 84, stops: ['Eberswalde', 'Angermünde'] }],
    blurb: 'Berlin to the Baltic, open since August 1843. Grain goes down, and English coal comes up.',
  },
  {
    id: 'lower-silesian', name: 'Lower Silesian-Märkisch Railway', short: 'Lower Silesian', gauge: 'standard', chartered: 1843, control: 'Berlin and Breslau bankers', baron: 'borsig',
    stock: 2.2 * M, bonds: 0.6 * M, insiders: 0.2, condition: 0.8,
    segments: [{ from: 'berlin', to: 'frankfurt-oder', miles: 50 }],
    blurb: 'Berlin to Frankfurt on the Oder is open, and the line on to Breslau is conceded. The Prussian state has taken stock in it, which gives the ministers a seat on the board.',
  },
  {
    id: 'berlin-hamburg', name: 'Berlin and Hamburg Railway', short: 'Berlin-Hamburg', gauge: 'standard', chartered: 1841, control: 'Berlin and Hamburg merchants, with Major von Moltke among them',
    stock: 8 * M, bonds: 0, insiders: 0.25, condition: 1, segments: [],
    blurb: 'Five governments signed a treaty for it in November 1841. The first tenth of eight million thalers has just been subscribed. Major Helmuth von Moltke sits on the committee, and has put his savings into it.',
  },
  {
    id: 'altona-kiel', name: 'King Christian VIII Baltic Railway', short: 'Altona & Kiel', gauge: 'standard', chartered: 1840, control: 'Altona merchants and the Danish crown',
    stock: 2.8 * M, bonds: 0, insiders: 0.27, condition: 1, segments: [],
    blurb: 'Sea to sea across Holstein, from Altona to Kiel, without a mile in Hamburg. The King of Denmark holds a quarter of the stock and gave it his name.',
  },
  // Silesia and the East.
  {
    id: 'upper-silesian', name: 'Upper Silesian Railway', short: 'Upper Silesian', gauge: 'standard', chartered: 1841, control: 'Count Renard and the Silesian mine owners',
    stock: 2.4 * M, bonds: 0.8 * M, insiders: 0.25, condition: 0.85, localFactor: 1.05,
    segments: [{ from: 'breslau', to: 'brieg', miles: 26 }, { from: 'brieg', to: 'oppeln', miles: 25 }],
    blurb: 'Breslau toward the coal, zinc and iron of the magnates. Open to Oppeln, with fifty miles to go.',
  },
  {
    id: 'breslau-freiburg', name: 'Breslau, Schweidnitz and Freiburg Railway', short: 'Breslau-Freiburg', gauge: 'standard', chartered: 1841, control: 'A Breslau board',
    stock: 1.5 * M, bonds: 0.6 * M, insiders: 0.15, condition: 0.85,
    segments: [{ from: 'breslau', to: 'schweidnitz', miles: 36 }],
    blurb: 'Breslau to the foot of the hills. The Waldenburg pits, which are the reason for it, are ten steep miles further.',
  },
  {
    id: 'wilhelmsbahn', name: 'Wilhelm Railway', short: 'Wilhelm', gauge: 'standard', chartered: 1844, control: 'The Duke of Ratibor',
    stock: 1.2 * M, bonds: 0, insiders: 0.25, condition: 1, segments: [],
    blurb: 'A short road up the Oder by Ratibor to the Austrian border, where Rothschild\'s line from Vienna will meet it.',
  },
  {
    id: 'stargard-posen', name: 'Stargard and Posen Railway', short: 'Stargard-Posen', gauge: 'standard', chartered: 1845, control: 'Stettin merchants and the landowners of Posen',
    stock: 5 * M, bonds: 0, insiders: 0.2, condition: 1, segments: [],
    blurb: 'Posen\'s rye to the sea at Stettin. The Prussian state guarantees its interest, and will want something for it.',
  },
  // Franconia.
  {
    id: 'ludwigs', name: 'Ludwig Railway', short: 'Nuremberg & Fürth', gauge: 'standard', chartered: 1834, control: 'Nuremberg shopkeepers',
    stock: 0.13 * M, bonds: 0, insiders: 0.2, condition: 0.7,
    segments: [{ from: 'nuremberg', to: 'furth', miles: 4 }],
    blurb: 'The first railroad in Germany, opened in December 1835. Four miles long, half its trains drawn by horses, and it has paid as much as twenty percent.',
  },
];

const barons: Baron[] = [
  {
    id: 'hansemann', name: 'David Hansemann', born: 1790, color: '#8c1d2a', cash: 450_000, leaves: 1864, leavesMonth: 8, heir: 'adolph',
    leavesText: 'David Hansemann dies at Schlangenbad. He sold wool, wrote the book on Prussian railroads, was finance minister for a summer and founded the Disconto-Gesellschaft. His son Adolph has the bank.',
    blurb: 'A pastor\'s son who made his money in wool at Aachen and founded a fire insurance company that gives half its profit to schools. He wrote the pamphlet that made Prussia think about railroads, and helped to found three of them.',
    aims: {
      aggression: 0.45, raiding: 0.6, building: 0.8, pooling: 0.7,
      targets: ['dusseldorf-elberfeld', 'rhenish', 'bergisch-markisch', 'magdeburg-leipzig'],
      plans: [['cologne-minden', 'hamm', 'munster'], ['cologne-minden', 'dortmund', 'hagen'], ['cologne-minden', 'minden', 'hanover']],
      summary: 'Wants one railroad from the Rhine to Berlin, a parliament to go with it, and Prussia\'s money on terms that leave him in charge.',
    },
  },
  {
    id: 'mevissen', name: 'Gustav Mevissen', born: 1815, color: '#1747a6', cash: 400_000, leaves: 1899, leavesMonth: 8,
    leavesText: 'Gustav von Mevissen dies at Godesberg, eighty-four years old. He was president of a railroad for thirty-six years and a founder of nearly everything else on the Rhine. His library goes to a school of commerce that Cologne has not built yet.',
    blurb: 'A yarn merchant\'s son from Dülken who reads Hegel, and is president of the Rhenish at twenty-eight. He will go on to found banks, mines and insurance companies, and he holds on to the Rhenish through all of it.',
    aims: {
      aggression: 0.6, raiding: 0.6, building: 0.8, pooling: 0.5,
      targets: ['bonn-cologne', 'dusseldorf-elberfeld', 'taunus', 'palatine-ludwigs'],
      plans: [['rhenish', 'aachen', 'gladbach'], ['rhenish', 'krefeld', 'wesel'], ['rhenish', 'koblenz', 'trier']],
      summary: 'Wants both banks of the Rhine from Holland to Mainz, and a share of the Ruhr\'s coal.',
    },
  },
  {
    id: 'harkort', name: 'Friedrich Harkort', born: 1793, color: '#21862f', cash: 220_000, leaves: 1880, leavesMonth: 3,
    leavesText: 'Friedrich Harkort dies at Hombruch, eighty-seven years old. He laid the first rails on the Ruhr with his own hands, sat for the liberals in every chamber there was, and leaves a great deal of advice.',
    blurb: 'The father of the Ruhr. He built steam engines in a ruined castle at Wetter and laid a trial railroad in a garden in 1826, to show the farmers. He has been right about everything and made very little money from it.',
    aims: {
      aggression: 0.5, raiding: 0.4, building: 0.95, pooling: 0.4,
      targets: ['dusseldorf-elberfeld'],
      plans: [['bergisch-markisch', 'elberfeld', 'cologne'], ['bergisch-markisch', 'hagen', 'paderborn'], ['bergisch-markisch', 'dortmund', 'munster']],
      summary: 'Wants a railroad to every pit and forge between the Ruhr and the Sieg, whoever pays for it.',
    },
  },
  {
    id: 'borsig', name: 'August Borsig', born: 1804, color: '#d08a00', cash: 350_000, leaves: 1854, leavesMonth: 7,
    leavesText: 'August Borsig dies in Berlin at fifty, two months after his five hundredth locomotive left the works. Half of Berlin walks behind the coffin.',
    blurb: 'A carpenter\'s son from Breslau who beat the English at building locomotives. Every Berlin road runs his engines, and he takes some of his pay in their stock.',
    aims: {
      aggression: 0.35, raiding: 0.5, building: 0.7, pooling: 0.7,
      targets: ['berlin-stettin', 'berlin-anhalt', 'upper-silesian', 'berlin-potsdam'],
      plans: [['lower-silesian', 'guben', 'cottbus'], ['lower-silesian', 'liegnitz', 'glogau'], ['berlin-stettin', 'stettin', 'stralsund']],
      summary: 'Wants roads that buy engines from his shop, and Silesian coal and iron to make them with.',
    },
  },
  {
    id: 'krupp', name: 'Alfred Krupp', born: 1812, color: '#5d5148', cash: 500_000, arrives: 1852, arrivesMonth: 3, debut: 'takeover', leaves: 1887, leavesMonth: 7,
    leavesText: 'Alfred Krupp dies in the Villa Hügel, alone with his physician. He took over seven men and leaves twenty thousand. His son Fritz has the works, and does not care for railroad shares.',
    arrivesText: 'Alfred Krupp of Essen, who showed London a steel ingot of two tons last year, has a tire for railroad wheels that is rolled without a weld. Every road in Germany wants it, and he has begun to buy their stock.',
    blurb: 'He took over a bankrupt forge with seven men at fourteen. His seamless steel tires have made him rich, and the three rings of his trademark are three of them.',
    aims: {
      aggression: 0.5, raiding: 0.55, building: 0.4, pooling: 0.5,
      targets: ['bergisch-markisch', 'cologne-minden', 'dusseldorf-elberfeld'],
      summary: 'Wants the roads that carry his coal and ore in and his steel out, and does not care for partners.',
    },
  },
  {
    id: 'bleichroder', name: 'Gerson Bleichröder', born: 1822, color: '#7a3db0', cash: 900_000, arrives: 1855, arrivesMonth: 9, debut: 'takeover', leaves: 1893, leavesMonth: 2, heir: 'furstenberg',
    leavesText: 'Gerson von Bleichröder dies in the Behrenstrasse. He had been blind for years, and still knew what everything was worth. His sons like horses. Carl Fürstenberg, who learned the trade in his counting house, takes over his railroad shares for the Berliner Handels-Gesellschaft.',
    arrivesText: 'Gerson Bleichröder takes over the Berlin banking house of his late father, with the correspondence of the Rothschilds and a great many railroad shares.',
    blurb: 'Banker of the Behrenstrasse and the Rothschilds\' man in Berlin. He writes to Paris and London every day, and is told things first.',
    aims: {
      aggression: 0.35, raiding: 0.8, building: 0.3, pooling: 0.8,
      targets: ['berlin-anhalt', 'cologne-minden', 'thuringian', 'upper-silesian', 'berlin-hamburg'],
      summary: 'Buys quietly, on good information, and prefers a railroad that somebody else has already built.',
    },
  },
  {
    id: 'strousberg', name: 'Bethel Henry Strousberg', born: 1823, color: '#c2551d', cash: 300_000, arrives: 1862, arrivesMonth: 6, debut: 'found', leaves: 1875, leavesMonth: 10, heir: 'adolph',
    broke: {
      spared: 'A Moscow bank that had lent millions to Dr. Strousberg has failed, and the Russians wished to have him locked up. He has paid them. Every window of the palace in the Wilhelmstrasse is lit tonight, so that Berlin may see who is at home.',
      dies: 1884, month: 5, text: 'Dr. Bethel Henry Strousberg dies in Berlin at sixty, in the middle of a plan. His railroads go to Adolph von Hansemann, who had been expecting them since 1875.',
    },
    leavesText: 'Dr. Strousberg is bankrupt. A Moscow bank that had lent him millions has failed, the Russians have locked him up, and his palace in the Wilhelmstrasse, his pictures and his ironworks are for sale. Adolph von Hansemann takes his railroads for a small part of what they cost.',
    arrivesText: 'Dr. Bethel Henry Strousberg, lately an insurance agent and editor in London, has got English builders a concession for a railroad in East Prussia. He says he can build any line in Germany without money.',
    blurb: 'Born in East Prussia, bred in London, and back with a doctorate nobody can trace. He pays his builders in shares at par, and lets them sell for what they can get.',
    aims: {
      aggression: 0.7, raiding: 0.7, building: 1, pooling: 0.2,
      targets: ['berlin-stettin', 'stargard-posen', 'berlin-potsdam'],
      plans: [['berlin-stettin', 'kolberg', 'stolp'], ['berlin-stettin', 'stolp', 'danzig'], ['berlin-stettin', 'stettin', 'stralsund'], ['berlin-potsdam', 'brandenburg', 'stendal']],
      summary: 'Wants to build everything at once, and to be paid before it is finished.',
    },
  },
  {
    id: 'adolph', name: 'Adolph von Hansemann', born: 1826, color: '#0b8f8a', cash: 700_000, heirOf: 'hansemann', arrives: 1864, arrivesMonth: 8, leaves: 1903, leavesMonth: 12,
    leavesText: 'Adolph von Hansemann dies in Berlin after thirty-nine years at the head of the Disconto-Gesellschaft. The bank will go on without him. It is said that it was hard to tell the two apart.',
    blurb: 'David Hansemann\'s son, and head of the Disconto-Gesellschaft. Cold, quick and thorough, he likes to buy when others have to sell.',
    aims: {
      aggression: 0.45, raiding: 0.85, building: 0.4, pooling: 0.8,
      targets: ['bergisch-markisch', 'rhenish', 'magdeburg-halberstadt'],
      summary: 'Waits for a rival to be short of money, and then makes an offer.',
    },
  },
  {
    id: 'kirdorf', name: 'Emil Kirdorf', born: 1847, color: '#3b4a57', cash: 10 * M, arrives: 1873, arrivesMonth: 3, debut: 'takeover',
    arrivesText: 'Emil Kirdorf, whose father\'s mill failed when he was a boy, is made commercial director of the new Gelsenkirchen mining company at twenty-five. He thinks that coal is sold by too many people, and carried by too many as well.',
    blurb: 'Commercial director of the Gelsenkirchen Mining Company. He wants one price for coal and one man to set it, and will not sit in a room with a trade union.',
    aims: {
      aggression: 0.6, raiding: 0.65, building: 0.4, pooling: 0.95,
      targets: ['cologne-minden', 'bergisch-markisch', 'rhenish'],
      summary: 'Wants the coal roads out of the Ruhr in hands that will keep to a rate.',
    },
  },
  {
    id: 'thyssen', name: 'August Thyssen', born: 1842, color: '#a3591c', cash: 25 * M, arrives: 1883, arrivesMonth: 5, debut: 'takeover',
    arrivesText: 'August Thyssen, who rolls iron hoops at Mülheim, has begun to buy up a colliery on the Rhine called the German Emperor, a few shares at a time. He eats his luncheon out of a tin and travels third class, and he is buying railroad stock too.',
    blurb: 'He began in 1871 with a strip mill at Mülheim. He means to have his own coal, ore, steel, ships and rails, one after another, and says that if he rests he rusts.',
    aims: {
      aggression: 0.6, raiding: 0.75, building: 0.7, pooling: 0.3,
      targets: ['rhenish', 'bergisch-markisch', 'cologne-minden'],
      plans: [['rhenish', 'duisburg', 'munster'], ['bergisch-markisch', 'essen', 'munster']],
      summary: 'Wants to own every step from the pit to the rail, and the railroad between them.',
    },
  },
  {
    id: 'siemens', name: 'Georg von Siemens', born: 1839, color: '#2a6f97', cash: 70 * M, arrives: 1888, arrivesMonth: 10, debut: 'takeover', leaves: 1901, leavesMonth: 10, heir: 'gwinner',
    arrivesText: 'Georg Siemens of the Deutsche Bank has the Sultan\'s signature for a railroad to Angora. He says that a bank which builds in Asia should know something about railroads at home, and has bought into one.',
    leavesText: 'Georg von Siemens dies in Berlin at sixty-two. He ran the Deutsche Bank for thirty years, took a railroad into the middle of Anatolia, and never found time for the paperwork. Arthur von Gwinner has his chair, and the paperwork.',
    blurb: 'A lawyer who laid telegraph lines in Persia for his cousin and has run the Deutsche Bank since 1870. He sits in the Reichstag, writes on the backs of envelopes and has a map of Mesopotamia on his wall.',
    aims: {
      aggression: 0.4, raiding: 0.75, building: 0.6, pooling: 0.7,
      targets: ['berlin-hamburg', 'berlin-anhalt', 'upper-silesian'],
      summary: 'Wants roads that lead to a port or a frontier, and a seat on every board that has one to give.',
    },
  },
  {
    id: 'gwinner', name: 'Arthur von Gwinner', born: 1856, color: '#5b8f3a', cash: 20 * M, heirOf: 'siemens', arrives: 1901, arrivesMonth: 10,
    blurb: 'Son of the philosopher Schopenhauer\'s executor. He learned banking in Madrid and diplomacy at Constantinople, collects minerals, and answers every letter the day it comes.',
    aims: {
      aggression: 0.35, raiding: 0.7, building: 0.5, pooling: 0.85,
      targets: ['berlin-hamburg', 'berlin-anhalt', 'upper-silesian'],
      summary: 'Wants quiet dividends at home to pay for an unquiet railroad to Baghdad.',
    },
  },
  {
    id: 'stinnes', name: 'Hugo Stinnes', born: 1870, color: '#6d2e46', cash: 50 * M, arrives: 1893, arrivesMonth: 4, debut: 'takeover',
    arrivesText: 'Hugo Stinnes of Mülheim has left the family firm to his cousins and set up for himself in coal, ships and whatever is going. He is twenty-three. He worked for a few months underground, so that nobody could tell him anything about it.',
    blurb: 'A coal merchant\'s grandson in a black coat that does not fit. He buys at the bottom, never explains, and means to sell electric light to every town between the Rhine and the Lippe.',
    aims: {
      aggression: 0.75, raiding: 0.9, building: 0.6, pooling: 0.2,
      targets: ['bergisch-markisch', 'cologne-minden', 'rhenish'],
      summary: 'Buys whatever is cheap, and finds out afterward what it is good for.',
    },
  },
  {
    id: 'furstenberg', name: 'Carl Fürstenberg', born: 1850, color: '#b8892b', cash: 30 * M, heirOf: 'bleichroder', arrives: 1893, arrivesMonth: 2,
    blurb: 'Head of the Berliner Handels-Gesellschaft, which has one office and needs no more. He is the best talker on the Berlin Exchange, and says that shareholders are stupid and insolent. They give him their money, and then they want dividends.',
    aims: {
      aggression: 0.3, raiding: 0.75, building: 0.4, pooling: 0.8,
      targets: ['berlin-stettin', 'breslau-freiburg', 'upper-silesian'],
      summary: 'Backs men rather than railroads, and leaves the railroad when the man gets dull.',
    },
  },
];

export const germany1844: RailScenario = {
  id: 'germany-1844',
  minFlow: 0.55,
  name: 'Iron and Empire',
  region: 'Germany',
  startYear: 1844,
  endYear: 1914,
  endMonth: 8,
  startingCash: 200_000,
  currency: 'ℳ',
  opening: 'There is no Germany. There are thirty-nine governments, a customs union, and twenty short railroads that stop at each other\'s borders.',
  cities: GERMAN_TOWNS,
  railroads: [...PRIVATE, ...STATES, ...FOREIGN],
  barons,
  bounds: { west: 5.55, east: 23.1, south: 47.2, north: 55.1 },
  census: 1844,
  sourceNote: 'Routes, mileages and opening dates follow the lines as they were built. Capital figures are approximate, chosen to show each company\'s size against the others. Populations are rounded from the states\' own counts. The books are in thalers and shown in marks, at three to the thaler.',
};
