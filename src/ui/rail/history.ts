import type { Biography } from './biographies';
import { BRITISH_FIGURES, BRITISH_RAIL_HISTORIES } from './historyBritain';
import { GERMAN_EPISODES, GERMAN_FIGURES, GERMAN_RAIL_HISTORIES } from './historyGermany';
import { JAPANESE_EPISODES, JAPANESE_RAIL_HISTORIES } from './historyJapan';
import { SOUTH_EPISODES, SOUTH_FIGURES, SOUTH_RAIL_HISTORIES } from './historySouth';

// The History pages: lives of railroad men who do not sit across the table in
// the game, and short histories of the great roads, each with its route drawn
// at several dates. The links are between cities on the game's map, so a line
// that ran by way of smaller places is drawn city to city. Dates are as the
// standard histories give them and are set down from memory: check them
// against a reference before leaning on any one.

export interface Figure extends Biography {
  name: string;
  /** What he was, in a few words, for the index. */
  role: string;
}

const AMERICAN_FIGURES: Figure[] = [
  {
    id: 'morgan', name: 'J. Pierpont Morgan', role: 'Banker and reorganizer',
    born: '17 April 1837, Hartford, Connecticut', died: '31 March 1913, Rome',
    roads: ['New York Central', 'Erie', 'Reading', 'Southern', 'Northern Pacific'],
    paragraphs: [
      'The son of a banker in the London trade, Morgan came into railroads through their bonds. In 1879 he sold a great block of William H. Vanderbilt\'s New York Central stock in London without breaking the price, and took a seat on the board as the buyers\' man.',
      'After the panic of 1893 a third of the country\'s mileage was in the hands of receivers, and Morgan\'s house reorganized road after road, cutting the fixed charges, assessing the shareholders, and putting its own men in a voting trust until the dividends came back. The papers called the process Morganization.',
    ],
    accomplishments: ['Made peace between the Central and the Pennsylvania aboard his yacht Corsair in 1885', 'Reorganized the Erie, the Reading, the Southern and the Northern Pacific in the 1890s', 'Formed the Northern Securities Company with James J. Hill in 1901'],
    scandals: ['Northern Securities was dissolved by the Supreme Court in 1904 as a combination in restraint of trade', 'Called before the Pujo Committee in 1912 to answer for the "money trust"'],
  },
  {
    id: 'cooke', name: 'Jay Cooke', role: 'Financier of the Northern Pacific',
    born: '10 August 1821, Sandusky, Ohio', died: '16 February 1905, Ogontz, Pennsylvania',
    roads: ['Northern Pacific'],
    paragraphs: [
      'Cooke sold the Union\'s war bonds to farmers and clerks through a nation-wide army of agents, and came out of the war the best-known banker in America.',
      'In 1870 he took on the bonds of the Northern Pacific, a road to be built from Lake Superior to Puget Sound through country with hardly a settler in it. The bonds would not sell fast enough to pay for the track. On 18 September 1873 Jay Cooke and Company closed its doors, and the panic that followed shut the Stock Exchange for ten days.',
    ],
    accomplishments: ['Placed more than a billion dollars of government bonds during the Civil War', 'Carried the Northern Pacific to the Missouri River at Bismarck'],
    scandals: ['His failure set off the Panic of 1873 and six years of depression', 'His pamphlets praised the Northern Pacific country so warmly that it was nicknamed Jay Cooke\'s Banana Belt'],
  },
  {
    id: 'huntington', name: 'Collis P. Huntington', role: 'Builder of the Central and Southern Pacific',
    born: '22 October 1821, Harwinton, Connecticut', died: '13 August 1900, Raquette Lake, New York',
    roads: ['Central Pacific', 'Southern Pacific', 'Chesapeake and Ohio'],
    paragraphs: [
      'A Sacramento hardware merchant, Huntington was one of the four partners who built the Central Pacific east from California. He was the one who lived in the East, buying the iron and the engines and working Congress for the subsidy.',
      'When the Pacific road was done he took up the Chesapeake and Ohio, carried it over the mountains to the river that bears the name of the town he founded, and for a time controlled rails from the Atlantic to the Pacific.',
    ],
    accomplishments: ['Finished the Central Pacific to Promontory in 1869', 'Completed the Chesapeake and Ohio to the Ohio River in 1873', 'Founded Newport News and its shipyard'],
    scandals: ['His letters to David Colton, read out in court in 1883, set down what congressmen and legislators cost', 'The partners\' Contract and Finance Company built the road at prices they set themselves, and its books were never found'],
  },
  {
    id: 'hill', name: 'James J. Hill', role: 'The Empire Builder',
    born: '16 September 1838, Eramosa, Canada West', died: '29 May 1916, St. Paul, Minnesota',
    roads: ['St. Paul, Minneapolis and Manitoba', 'Great Northern', 'Northern Pacific', 'Chicago, Burlington and Quincy'],
    paragraphs: [
      'Hill was a St. Paul steamboat and coal agent who in 1878, with three partners, bought the bankrupt St. Paul and Pacific for a fraction of its bonds. He rebuilt it, pushed it to the Canadian line and then west.',
      'His Great Northern reached Puget Sound in 1893 with no land grant west of Minnesota, on easy grades, built no faster than the country could be settled to feed it. It was the one transcontinental that did not go to a receiver in the depression that followed.',
    ],
    accomplishments: ['Completed the Great Northern to Seattle in 1893', 'Took control of the Northern Pacific after its failure, and of the Burlington in 1901'],
    scandals: ['His fight with Harriman for the Northern Pacific in May 1901 cornered the stock and set off a panic', 'Northern Securities, his holding company, was broken up by the Supreme Court in 1904'],
  },
  {
    id: 'harriman', name: 'Edward H. Harriman', role: 'Rebuilder of the Union Pacific',
    born: '20 February 1848, Hempstead, New York', died: '9 September 1909, Arden, New York',
    roads: ['Illinois Central', 'Union Pacific', 'Southern Pacific', 'Chicago and Alton'],
    paragraphs: [
      'A Wall Street broker at twenty-two, Harriman learned railroads on the board of the Illinois Central. In 1898 he took charge of the Union Pacific as it came out of receivership, rode the whole line in a car pushed ahead of the engine, and spent tens of millions straightening and regrading it.',
      'After Huntington\'s death he bought control of the Southern Pacific and ran the two as one system from Omaha to San Francisco and New Orleans.',
    ],
    accomplishments: ['Rebuilt the Union Pacific into the best-paying road in the West', 'Built the Lucin Cutoff across the Great Salt Lake', 'Turned the Colorado River back into its bed after it flooded the Imperial Valley'],
    scandals: ['The Interstate Commerce Commission found in 1907 that his syndicate had loaded the Chicago and Alton with tens of millions of new securities', 'President Roosevelt called him an undesirable citizen'],
  },
  {
    id: 'pullman', name: 'George M. Pullman', role: 'Maker of the sleeping car',
    born: '3 March 1831, Brocton, New York', died: '19 October 1897, Chicago',
    roads: ['Pullman\'s Palace Car Company'],
    paragraphs: [
      'Pullman made his first money raising Chicago\'s buildings out of the mud. In 1864 he built the Pioneer, a sleeping car wider, higher and far finer than any before it, and from 1867 his company kept ownership of its cars and hired them to the railroads with their porters and conductors.',
      'In 1880 he built a model town south of Chicago for his workmen, with rents set to pay six percent.',
    ],
    accomplishments: ['Put sleeping, dining and parlor cars on nearly every through train in the country', 'Introduced the enclosed vestibule in 1887'],
    scandals: ['Cut wages in 1894 without cutting the rents in his town, and the strike that followed stopped the western railroads until federal troops were sent in', 'The Illinois courts ordered the company to sell the town'],
  },
  {
    id: 'westinghouse', name: 'George Westinghouse', role: 'Inventor of the air brake',
    born: '6 October 1846, Central Bridge, New York', died: '12 March 1914, New York',
    roads: ['Westinghouse Air Brake Company', 'Union Switch and Signal'],
    paragraphs: [
      'At twenty-two Westinghouse patented a brake worked by compressed air from the engine, so that the engineer could stop the whole train himself in place of whistling for brakemen to run along the car roofs. A trial on the Panhandle in 1869 stopped a train short of a wagon stalled on the track.',
      'His automatic brake of 1872 applied itself if the train broke in two. He went on to signals and interlocking, and then to alternating current.',
    ],
    accomplishments: ['Patented the air brake in 1869 and the automatic air brake in 1872', 'Proved a quick-acting brake for long freight trains in the Burlington trials of 1887', 'The Safety Appliance Act of 1893 made air brakes and automatic couplers the law'],
    scandals: ['Lost control of his electric company in the panic of 1907'],
  },
  {
    id: 'adams', name: 'Charles Francis Adams Jr.', role: 'Critic and regulator',
    born: '27 May 1835, Boston', died: '20 March 1915, Washington',
    roads: ['Union Pacific'],
    paragraphs: [
      'The grandson and great-grandson of presidents, Adams came home from the war and made the railroads his study. His "A Chapter of Erie" of 1869 told the story of Drew, Gould and Fisk to a public that had only half understood it.',
      'He led the Massachusetts Board of Railroad Commissioners, which had no power but to investigate and publish, and found that publicity did a good deal. In 1884 he became president of the Union Pacific, and in 1890 Jay Gould turned him out.',
    ],
    accomplishments: ['Wrote "Chapters of Erie" with his brother Henry', 'Chaired the first effective state railroad commission, from 1872', 'Arbitrated the Eastern Trunk Line pool'],
    scandals: ['Left the Union Pacific deep in floating debt, and wrote afterward that he had been no match for the men he dealt with'],
  },
  {
    id: 'durant', name: 'Thomas C. Durant', role: 'Promoter of the Union Pacific',
    born: '6 February 1820, Lee, Massachusetts', died: '5 October 1885, North Creek, New York',
    roads: ['Mississippi and Missouri', 'Union Pacific', 'Adirondack'],
    paragraphs: [
      'A doctor who never practiced, Durant built the Rock Island\'s line across Iowa and in 1863 took hold of the Union Pacific as its vice-president and general manager.',
      'He had the road built by a construction company, the Crédit Mobilier of America, owned by the Union Pacific\'s own insiders, which was paid in the railroad\'s stock and bonds at whatever the work was said to cost.',
    ],
    accomplishments: ['Drove the Union Pacific more than a thousand miles from Omaha to Promontory in four years'],
    scandals: ['Organized the Crédit Mobilier, whose profits and whose gifts of stock to congressmen came out in 1872', 'Was held in his car by unpaid workmen on his way to the last spike until their wages were wired'],
  },
];

export interface RailEra {
  year: number;
  title: string;
  note: string;
  /** Stretches open by this date, as pairs of cities on the game's map. */
  links: [string, string][];
}

/** An episode of the age that is neither a man nor a road: a practice, a law, a panic. */
export interface Episode {
  id: string;
  title: string;
  /** The years it ran, in words. */
  years: string;
  paragraphs: string[];
  milestones: [string, string][];
  scenario?: string;
}

export interface RailHistory {
  id: string;
  name: string;
  /** The year the first of its companies was chartered or opened. */
  began: string;
  people: string[];
  paragraphs: string[];
  milestones: [string, string][];
  eras: RailEra[];
  /** The scenario it belongs to; left out, the 1865 game. */
  scenario?: string;
}

const chain = (...ids: string[]): [string, string][] => ids.slice(1).map((id, i) => [ids[i]!, id]);

const NYC_1853 = [...chain('albany', 'schenectady', 'utica', 'syracuse', 'rochester', 'buffalo'), ...chain('syracuse', 'auburn', 'rochester'), ...chain('rochester', 'lockport')];
const NYC_1869 = [...NYC_1853, ...chain('new-york', 'poughkeepsie', 'albany')];
const NYC_1878 = [...NYC_1869, ...chain('buffalo', 'dunkirk', 'erie', 'cleveland', 'sandusky', 'toledo', 'south-bend', 'chicago'), ...chain('detroit', 'ann-arbor', 'jackson', 'kalamazoo', 'chicago'), ...chain('buffalo', 'detroit'), ...chain('toledo', 'detroit')];
const NYC_1900 = [...NYC_1878, ...chain('cleveland', 'mansfield', 'columbus', 'dayton', 'cincinnati'), ...chain('cleveland', 'indianapolis', 'terre-haute', 'st-louis'), ...chain('cincinnati', 'indianapolis', 'lafayette', 'chicago'), ...chain('albany', 'pittsfield', 'springfield-ma', 'worcester', 'boston'), ...chain('jackson', 'lansing'), ...chain('jackson', 'grand-rapids'), ...chain('syracuse', 'oswego')];

const PRR_1854 = chain('harrisburg', 'altoona', 'johnstown', 'pittsburgh');
const PRR_1858 = [...PRR_1854, ...chain('philadelphia', 'lancaster', 'harrisburg')];
const PRR_1869 = [...PRR_1858, ...chain('pittsburgh', 'mansfield', 'lima', 'fort-wayne', 'chicago'), ...chain('pittsburgh', 'steubenville', 'columbus'), ...chain('harrisburg', 'williamsport', 'erie')];
const PRR_1873 = [...PRR_1869, ...chain('new-york', 'philadelphia'), ...chain('harrisburg', 'baltimore', 'alexandria'), ...chain('columbus', 'richmond-in', 'indianapolis', 'terre-haute', 'st-louis'), ...chain('columbus', 'dayton', 'cincinnati'), ...chain('pittsburgh', 'youngstown', 'cleveland'), ...chain('richmond-in', 'chicago')];
const PRR_1900 = [...PRR_1873, ...chain('philadelphia', 'baltimore'), ...chain('fort-wayne', 'kalamazoo', 'grand-rapids'), ...chain('mansfield', 'toledo'), ...chain('williamsport', 'elmira'), ...chain('indianapolis', 'louisville'), ...chain('pittsburgh', 'erie')];

const BO_1831 = chain('baltimore', 'frederick');
const BO_1853 = [...chain('baltimore', 'frederick', 'cumberland', 'grafton', 'wheeling'), ...chain('baltimore', 'alexandria')];
const BO_1866 = [...BO_1853, ...chain('grafton', 'parkersburg'), ...chain('wheeling', 'zanesville', 'columbus')];
const BO_1874 = [...BO_1866, ...chain('cumberland', 'pittsburgh'), ...chain('columbus', 'mansfield', 'sandusky'), ...chain('mansfield', 'chicago')];
const BO_1893 = [...BO_1874, ...chain('parkersburg', 'chillicothe', 'cincinnati', 'vincennes', 'st-louis'), ...chain('baltimore', 'philadelphia'), ...chain('pittsburgh', 'akron', 'mansfield'), ...chain('akron', 'cleveland')];

const ERIE_1851 = chain('new-york', 'binghamton', 'elmira', 'hornellsville', 'dunkirk');
const ERIE_1865 = [...ERIE_1851, ...chain('hornellsville', 'buffalo'), ...chain('elmira', 'rochester')];
const ERIE_1883 = [...ERIE_1865, ...chain('hornellsville', 'meadville', 'youngstown', 'akron', 'mansfield', 'dayton', 'cincinnati'), ...chain('mansfield', 'lima', 'chicago'), ...chain('youngstown', 'cleveland'), ...chain('binghamton', 'scranton')];

const AMERICAN_HISTORIES: RailHistory[] = [
  {
    id: 'nyc', name: 'New York Central', began: '1826, as the Mohawk and Hudson, consolidated 1853',
    people: ['Erastus Corning', 'Dean Richmond', 'Cornelius Vanderbilt', 'William H. Vanderbilt', 'Chauncey Depew'],
    paragraphs: [
      'The Central began as ten short roads laid end to end along the Erie Canal, the first of them the Mohawk and Hudson of 1831 between Albany and Schenectady. Erastus Corning, an Albany iron merchant, joined them into one company in 1853.',
      'It had no rails of its own into New York. Cornelius Vanderbilt, who held the Hudson River and the Harlem, stopped exchanging freight at Albany in January 1867 with the river frozen, and by the end of the year the Central\'s shareholders had asked him to take it. He joined it to the Hudson River road in 1869 and reached Chicago by buying into the Lake Shore and, after his death, the Michigan Central.',
      'With its water-level route and four tracks from Albany to Buffalo, it was the Pennsylvania\'s great rival for sixty years.',
    ],
    milestones: [['1831', 'The Mohawk and Hudson opens, Albany to Schenectady'], ['1853', 'Ten roads consolidated as the New York Central'], ['1867', 'Vanderbilt takes the presidency'], ['1869', 'Merged with the Hudson River Railroad, and the stock is nearly doubled'], ['1871', 'Grand Central Depot opens'], ['1874', 'Four tracks complete from Albany to Buffalo'], ['1885', 'The West Shore is leased, ending the war with the Pennsylvania'], ['1902', 'The Twentieth Century Limited begins running'], ['1914', 'The Lake Shore is merged into the New York Central Railroad']],
    eras: [
      { year: 1853, title: 'The consolidation', note: 'Albany to Buffalo, by the old main line and the Auburn road.', links: NYC_1853 },
      { year: 1869, title: 'To New York', note: 'The Hudson River Railroad brings the Central down to the city.', links: NYC_1869 },
      { year: 1878, title: 'To Chicago', note: 'The Lake Shore along the south of Lake Erie, and the Michigan Central and Canada Southern north of it.', links: NYC_1878 },
      { year: 1900, title: 'The Vanderbilt system', note: 'The Big Four to Cincinnati and St. Louis, and the Boston and Albany under lease.', links: NYC_1900 },
    ],
  },
  {
    id: 'prr', name: 'Pennsylvania Railroad', began: '1846',
    people: ['J. Edgar Thomson', 'Thomas A. Scott', 'George B. Roberts', 'Alexander Cassatt'],
    paragraphs: [
      'Philadelphia chartered the Pennsylvania in 1846 to keep the western trade from going to Baltimore and New York. J. Edgar Thomson, its chief engineer and then its president for twenty-two years, carried it over the Alleghenies by the Horseshoe Curve and reached Pittsburgh in 1854.',
      'Thomson built in stone and iron and paid for betterments out of earnings. After the war he and Thomas Scott leased the Fort Wayne to Chicago and the Panhandle to St. Louis and Cincinnati, and in 1871 the United Companies of New Jersey for a line to New York harbor.',
      'It called itself the Standard Railroad of the World, and paid a dividend every year from 1856 until its merger in 1968.',
    ],
    milestones: [['1846', 'Chartered'], ['1854', 'Open through to Pittsburgh over the Horseshoe Curve'], ['1857', 'Buys the state\'s Main Line of Public Works'], ['1869', 'Leases the Pittsburgh, Fort Wayne and Chicago'], ['1871', 'Leases the United New Jersey roads to Jersey City'], ['1877', 'The Pittsburgh riots destroy its yards and roundhouses'], ['1881', 'Buys the Philadelphia, Wilmington and Baltimore from under the B&O'], ['1910', 'Pennsylvania Station opens in New York']],
    eras: [
      { year: 1854, title: 'Over the mountains', note: 'Harrisburg to Pittsburgh.', links: PRR_1854 },
      { year: 1858, title: 'The Main Line', note: 'The state works give it its own road from Philadelphia.', links: PRR_1858 },
      { year: 1869, title: 'To Chicago', note: 'The Fort Wayne under lease, the Panhandle to Columbus, and the Philadelphia and Erie.', links: PRR_1869 },
      { year: 1873, title: 'New York, Washington and St. Louis', note: 'The New Jersey lease, the Northern Central and the Baltimore and Potomac, and the lines west of Columbus.', links: PRR_1873 },
      { year: 1900, title: 'The Standard Railroad', note: 'Its own line from Philadelphia to Baltimore, and branches to the lakes and into Michigan.', links: PRR_1900 },
    ],
  },
  {
    id: 'bo', name: 'Baltimore and Ohio', began: '1827',
    people: ['Philip E. Thomas', 'Benjamin Latrobe II', 'John W. Garrett', 'Robert Garrett'],
    paragraphs: [
      'The Baltimore and Ohio was the first common-carrier railroad chartered in America, begun on the Fourth of July 1828 to give Baltimore a road to the western waters. It took twenty-five years to reach the Ohio at Wheeling.',
      'John W. Garrett, president from 1858, kept it running through a war fought along its tracks, then pushed it to Chicago in 1874 and fought the Pennsylvania for every city it tried to enter. He paid ten percent while borrowing to do it, and his successors found the cupboard bare.',
    ],
    milestones: [['1827', 'Chartered'], ['1830', 'First thirteen miles open to Ellicott\'s Mills, and the Tom Thumb races a horse'], ['1835', 'The Washington branch opens'], ['1853', 'Reaches the Ohio River at Wheeling'], ['1874', 'Reaches Chicago'], ['1877', 'The great strike begins at Martinsburg'], ['1886', 'Opens its own line to Philadelphia'], ['1896', 'Goes to a receiver']],
    eras: [
      { year: 1831, title: 'The first road', note: 'Baltimore to Frederick, worked at first by horses.', links: BO_1831 },
      { year: 1853, title: 'To the Ohio', note: 'Over the mountains to Wheeling, with the branch to Washington.', links: BO_1853 },
      { year: 1866, title: 'Into Ohio', note: 'The Parkersburg branch and the Central Ohio to Columbus.', links: BO_1866 },
      { year: 1874, title: 'To Chicago', note: 'By way of the Sandusky road and a new line across northern Indiana, and to Pittsburgh by the Connellsville road.', links: BO_1874 },
      { year: 1893, title: 'The full system', note: 'Its own line to Philadelphia, and to Cincinnati and St. Louis by the roads it had long controlled.', links: BO_1893 },
    ],
  },
  {
    id: 'erie', name: 'Erie Railway', began: '1832, as the New York and Erie',
    people: ['Eleazar Lord', 'Daniel Drew', 'Jay Gould', 'James Fisk', 'Hugh Jewett'],
    paragraphs: [
      'The Erie was built across the southern tier of New York to a six-foot gauge, so that no other road could carry its cars away. When it reached Dunkirk in 1851 it was the longest railroad in the world, and it had cost three times the estimate.',
      'Daniel Drew, its treasurer, used its stock as a private gaming table for a decade. In 1868 he, Jay Gould and Jim Fisk printed tens of thousands of new shares to sell to Cornelius Vanderbilt, fled to Jersey City with the money, and bought a law in Albany to make it legal. Gould was turned out in 1872, and the road went to receivers in 1875, 1893 and again in the next century.',
    ],
    milestones: [['1832', 'Chartered'], ['1851', 'Open from Piermont on the Hudson to Dunkirk on Lake Erie'], ['1859', 'First receivership'], ['1868', 'The Erie War'], ['1872', 'Gould is ousted'], ['1880', 'The whole line changed to standard gauge in one day'], ['1883', 'Reaches Chicago by lease and by the Chicago and Atlantic']],
    eras: [
      { year: 1851, title: 'The Work of the Age', note: 'From the Hudson to Lake Erie on the broad gauge.', links: ERIE_1851 },
      { year: 1865, title: 'To Buffalo and Rochester', note: 'Branches to the lake ports the main line had missed.', links: ERIE_1865 },
      { year: 1883, title: 'To Chicago', note: 'The Atlantic and Great Western across Ohio, and a new road on to Chicago.', links: ERIE_1883 },
    ],
  },
  {
    id: 'lsms', name: 'Lake Shore and Michigan Southern', began: '1833, as the Erie and Kalamazoo, formed 1869',
    people: ['Amasa Stone', 'LeGrand Lockwood', 'Horace Clark', 'Cornelius Vanderbilt'],
    paragraphs: [
      'A chain of short roads along the south shore of Lake Erie, with the Michigan Southern beyond Toledo, joined in 1869 into one company from Buffalo to Chicago. LeGrand Lockwood, who had financed the joining, failed on Black Friday that September and his shares went to Vanderbilt.',
      'It was the level, straight continuation of the New York Central, and from 1873 it was run as one.',
    ],
    milestones: [['1852', 'The Michigan Southern reaches Chicago'], ['1869', 'Consolidated as the Lake Shore and Michigan Southern'], ['1873', 'Vanderbilt takes the presidency'], ['1876', 'The Ashtabula bridge falls under a passenger train'], ['1914', 'Merged into the New York Central']],
    eras: [
      { year: 1852, title: 'The Michigan Southern', note: 'Toledo to Chicago across northern Indiana.', links: chain('toledo', 'south-bend', 'chicago') },
      { year: 1869, title: 'Buffalo to Chicago', note: 'One company along the whole south shore.', links: [...chain('buffalo', 'dunkirk', 'erie', 'cleveland', 'sandusky', 'toledo', 'south-bend', 'chicago'), ...chain('toledo', 'detroit')] },
    ],
  },
  {
    id: 'mc', name: 'Michigan Central', began: '1836, as a state work, sold 1846',
    people: ['John W. Brooks', 'John Murray Forbes', 'James F. Joy', 'William H. Vanderbilt'],
    paragraphs: [
      'The State of Michigan began it and ran out of money at Kalamazoo. John Murray Forbes and his Boston friends bought it in 1846, relaid it with heavy rail and reached Chicago in 1852, a day ahead of the Michigan Southern.',
      'The Boston men used it as the trunk of a system that grew west as the Burlington. William H. Vanderbilt bought control in 1878.',
    ],
    milestones: [['1846', 'Sold by the state to Forbes and his associates'], ['1852', 'Reaches Chicago'], ['1878', 'Vanderbilt control'], ['1882', 'Leases the Canada Southern, for a short line to Buffalo']],
    eras: [
      { year: 1846, title: 'The state\'s road', note: 'Detroit to Kalamazoo, on strap rail.', links: chain('detroit', 'ann-arbor', 'jackson', 'kalamazoo') },
      { year: 1852, title: 'To Chicago', note: 'Round the foot of Lake Michigan.', links: chain('detroit', 'ann-arbor', 'jackson', 'kalamazoo', 'chicago') },
      { year: 1882, title: 'With the Canada Southern', note: 'Across Ontario to Buffalo, and north into the pine country.', links: [...chain('detroit', 'ann-arbor', 'jackson', 'kalamazoo', 'chicago'), ...chain('detroit', 'buffalo'), ...chain('jackson', 'lansing'), ...chain('jackson', 'grand-rapids')] },
    ],
  },
  {
    id: 'gt', name: 'Grand Trunk Railway of Canada', began: '1852',
    people: ['Sir Francis Hincks', 'Thomas Brassey', 'Sir Henry Tyler', 'Joseph Hickson'],
    paragraphs: [
      'Chartered by the Province of Canada and financed in London, the Grand Trunk was built by English contractors to an English standard and a provincial gauge of five feet six. It joined Montreal to Toronto in 1856 and crossed the St. Lawrence by the Victoria Bridge in 1859.',
      'It seldom paid its ordinary shareholders anything. In 1880 it reached Chicago over a line of its own through Michigan, and in 1882 it swallowed its old rival the Great Western.',
    ],
    milestones: [['1852', 'Chartered'], ['1853', 'Leases the line from Montreal to Portland, Maine'], ['1856', 'Montreal to Toronto open'], ['1859', 'The Victoria Bridge opens, and trains run through to Sarnia'], ['1873', 'Begins changing to standard gauge'], ['1880', 'Reaches Chicago'], ['1882', 'Absorbs the Great Western']],
    eras: [
      { year: 1856, title: 'Montreal to Toronto', note: 'With the leased line to the winter port at Portland.', links: [...chain('montreal', 'kingston', 'toronto'), ...chain('montreal', 'portland')] },
      { year: 1859, title: 'To Lake Huron', note: 'On through Toronto to Sarnia.', links: [...chain('montreal', 'kingston', 'toronto', 'sarnia'), ...chain('montreal', 'portland')] },
      { year: 1882, title: 'To Chicago, with the Great Western', note: 'A line across Michigan, and the Great Western\'s road by Hamilton and London.', links: [...chain('montreal', 'kingston', 'toronto', 'sarnia', 'lansing', 'south-bend', 'chicago'), ...chain('montreal', 'portland'), ...chain('toronto', 'hamilton', 'london-on', 'detroit'), ...chain('hamilton', 'buffalo'), ...chain('london-on', 'sarnia')] },
    ],
  },
  {
    id: 'co', name: 'Chesapeake and Ohio', began: '1836, as the Louisa Railroad',
    people: ['Edmund Fontaine', 'Williams C. Wickham', 'Collis P. Huntington', 'Melville Ingalls'],
    paragraphs: [
      'The Virginia Central, grown from the little Louisa Railroad, ran from Richmond over the Blue Ridge to the Shenandoah Valley and was wrecked in the war. Renamed the Chesapeake and Ohio in 1868, it found the money to finish in Collis Huntington, who carried it down the New River gorge to the Ohio in 1873.',
      'It failed that same year, and came back as a coal road. The New River and Kanawha fields made it rich, with tidewater piers at Newport News.',
    ],
    milestones: [['1836', 'The Louisa Railroad chartered'], ['1850', 'Renamed the Virginia Central'], ['1868', 'Becomes the Chesapeake and Ohio'], ['1873', 'Open to the Ohio River at Huntington, and first receivership'], ['1881', 'Extended down the Peninsula to Newport News'], ['1888', 'Reaches Cincinnati']],
    eras: [
      { year: 1857, title: 'The Virginia Central', note: 'Richmond to Staunton and the foot of the Alleghenies.', links: chain('richmond-va', 'charlottesville', 'staunton') },
      { year: 1873, title: 'To the Ohio', note: 'Through the New River gorge and down the Kanawha.', links: chain('richmond-va', 'charlottesville', 'staunton', 'charleston-wv') },
      { year: 1888, title: 'Tidewater to Cincinnati', note: 'East to deep water, and west along the Ohio.', links: [...chain('norfolk', 'richmond-va', 'charlottesville', 'staunton', 'charleston-wv', 'cincinnati'), ...chain('richmond-va', 'lynchburg')] },
    ],
  },
  {
    id: 'ba', name: 'Boston and Albany', began: '1831, as the Boston and Worcester',
    people: ['Nathan Hale', 'George Washington Whistler', 'Chester W. Chapin'],
    paragraphs: [
      'Boston\'s answer to the Erie Canal, the Boston and Worcester of 1835, and beyond it the Western Railroad, which Major Whistler carried over the Berkshires on grades that engineers of the day thought no engine could climb. The two quarreled over the division of through rates for twenty-five years before they merged in 1867.',
      'The New York Central leased it in 1900.',
    ],
    milestones: [['1835', 'Boston to Worcester open'], ['1841', 'The Western Railroad open to the Hudson'], ['1867', 'Consolidated as the Boston and Albany'], ['1900', 'Leased to the New York Central']],
    eras: [
      { year: 1835, title: 'The Boston and Worcester', note: 'Forty-four miles, among the first roads in New England.', links: chain('boston', 'worcester') },
      { year: 1841, title: 'Over the Berkshires', note: 'The Western Railroad to the Hudson opposite Albany.', links: chain('boston', 'worcester', 'springfield-ma', 'pittsfield', 'albany') },
    ],
  },
  {
    id: 'ca', name: 'Chicago and Alton', began: '1847, as the Alton and Sangamon',
    people: ['Benjamin Godfrey', 'Timothy Blackstone', 'Edward H. Harriman'],
    paragraphs: [
      'Built to bring the trade of central Illinois to the river at Alton, it became under Timothy Blackstone the best-run road between Chicago and St. Louis. He was president for thirty-five years, paid eight percent, and owed little.',
      'George Pullman\'s first sleeping car ran on it in 1859. In 1899 a syndicate led by Harriman bought it and laid some sixty millions of new securities on a property that had carried forty.',
    ],
    milestones: [['1847', 'Chartered'], ['1854', 'Trains run from Alton to Joliet'], ['1859', 'Pullman\'s first rebuilt sleeper runs on the line'], ['1864', 'Timothy Blackstone becomes president'], ['1899', 'Bought by the Harriman syndicate']],
    eras: [
      { year: 1865, title: 'Chicago to St. Louis', note: 'By Joliet, Bloomington and Springfield.', links: chain('chicago', 'joliet', 'bloomington', 'springfield', 'st-louis') },
    ],
  },
];

export const FIGURES: Figure[] = [...AMERICAN_FIGURES, ...BRITISH_FIGURES, ...SOUTH_FIGURES, ...GERMAN_FIGURES];
export const RAIL_HISTORIES: RailHistory[] = [...AMERICAN_HISTORIES, ...BRITISH_RAIL_HISTORIES, ...SOUTH_RAIL_HISTORIES, ...GERMAN_RAIL_HISTORIES, ...JAPANESE_RAIL_HISTORIES];
export const EPISODES: Episode[] = [...SOUTH_EPISODES, ...GERMAN_EPISODES, ...JAPANESE_EPISODES];

/** Whether a figure or history belongs to this scenario. */
export const ofScenario = (x: { scenario?: string }, scenarioId: string) => (x.scenario ?? 'trunk-lines-1865') === scenarioId;
