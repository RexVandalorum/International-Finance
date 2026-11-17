import { BRITISH_BIOGRAPHIES } from './historyBritain';
// Short lives of the rival barons, for the biographies page. Dates are as
// the standard biographies give them. A photograph can be added to an entry
// as `photo`, a small black-and-white image URL or data URI.

export interface Biography {
  id: string;
  born: string;
  died: string;
  /** Roads they ran or fought over, in their own time. */
  roads: string[];
  paragraphs: string[];
  accomplishments: string[];
  scandals: string[];
  photo?: string;
  /** The scenario a figure belongs to; left out, the 1865 game. */
  scenario?: string;
}

const AMERICAN: Biography[] = [
  {
    id: 'vanderbilt',
    born: '27 May 1794, Port Richmond, Staten Island',
    died: '4 January 1877, New York',
    roads: ['New York and Harlem', 'Hudson River', 'New York Central', 'Lake Shore and Michigan Southern', 'Canada Southern', 'Michigan Central'],
    paragraphs: [
      'Cornelius Vanderbilt started at sixteen with a sailboat ferrying passengers between Staten Island and Manhattan. He learned steam working for Thomas Gibbons, then built his own fleet on the Hudson and Long Island Sound. During the Gold Rush his Accessory Transit Company carried passengers across Nicaragua to California, and the newspapers named him the Commodore.',
      'In his late sixties he sold his ships and bought railroads. He took the Harlem in 1863 and the Hudson River in 1864, then forced the New York Central into his hands in 1867 by refusing to take its freight across the frozen Hudson. By his death he ran an unbroken line from New York to Chicago.',
      'He left about $100 million, most of it to his son William. It was the largest fortune in America.',
    ],
    accomplishments: ['Joined the Hudson River and the Central into one company in 1869', 'Built Grand Central Depot in 1871', 'Laid four tracks along the Central'],
    scandals: ['Cornered Harlem stock in 1863 and 1864 against legislators who sold it short', 'Lost millions to the Erie men in the Erie War of 1868', 'Added tens of millions of watered stock to the Central in the 1869 consolidation'],
  },
  {
    id: 'richmond',
    born: '31 March 1804, Barnard, Vermont',
    died: '27 August 1866, New York',
    roads: ['New York Central', 'Buffalo and Rochester'],
    paragraphs: [
      'Dean Richmond made his first money in salt at Syracuse and then in grain and lake shipping at Buffalo. He put that money into the short railroads strung across upstate New York, and he was one of the men who joined ten of them into the New York Central in 1853.',
      'He became its president in 1864 and kept its eastbound freight going to the Hudson River boats, which Vanderbilt resented. He was also the leader of the Democratic Party in the state.',
      'He died suddenly in 1866 at the New York house of Samuel Tilden, which left the Central without a leader just as Vanderbilt began to press it.',
    ],
    accomplishments: ['Helped form the New York Central in 1853', 'Chaired the New York Democratic State Committee'],
    scandals: ['None of his own of any size. The Central\'s dealings with the legislature at Albany drew the usual complaints.'],
  },
  {
    id: 'drew',
    born: '29 July 1797, Carmel, New York',
    died: '18 September 1879, New York',
    roads: ['Erie'],
    paragraphs: [
      'Daniel Drew began as a cattle drover. The story told about him is that he fed his herds salt and let them drink before the sale, so they weighed more; that is said to be where "watered stock" comes from. He ran steamboats on the Hudson against Vanderbilt and moved to Wall Street in 1844.',
      'As a director and treasurer of the Erie he used the road as his private trading account, lending it money and selling its stock short. In the Erie War of 1868 he, Jay Gould and James Fisk printed new Erie shares faster than Vanderbilt could buy them, then fled across the river to Jersey City with the money.',
      'Gould and Fisk later turned on him. The Panic of 1873 broke him, and he filed for bankruptcy in 1876. He died poor.',
    ],
    accomplishments: ['Founded the Drew Theological Seminary, now Drew University, in 1867'],
    scandals: ['Printed Erie stock through convertible bonds to defeat Vanderbilt\'s corner in 1868', 'Shorted the stock of the company he was treasurer of'],
  },
  {
    id: 'thomson',
    born: '10 February 1808, Delaware County, Pennsylvania',
    died: '27 May 1874, Philadelphia',
    roads: ['Pennsylvania', 'Pittsburgh, Fort Wayne and Chicago', 'Northern Central'],
    paragraphs: [
      'J. Edgar Thomson was a civil engineer. As chief engineer of the Georgia Railroad he chose the site of its western terminus, the town that became Atlanta. In 1847 the Pennsylvania Railroad hired him to carry its line over the Alleghenies, and he built the Horseshoe Curve to do it.',
      'He became president of the Pennsylvania in 1852 and held the post until he died. He leased lines to Chicago, to New York harbor and into the South, and made the Pennsylvania the largest corporation in the world.',
      'He was quiet, careful and seldom seen. Andrew Carnegie named his first steel works after him.',
    ],
    accomplishments: ['Built the Horseshoe Curve, opened in 1854', 'Leased the Fort Wayne road to Chicago in 1869 and the New Jersey lines in 1871', 'Left his estate to a fund for the daughters of railroad men killed at work'],
    scandals: ['The Pennsylvania was widely said to own the state legislature at Harrisburg', 'Backed Tom Scott\'s southern and western speculations, which lost heavily in 1873'],
  },
  {
    id: 'garrett',
    born: '31 July 1820, Baltimore',
    died: '26 September 1884, Deer Park, Maryland',
    roads: ['Baltimore and Ohio'],
    paragraphs: [
      'John W. Garrett came from a Baltimore merchant house and became president of the Baltimore and Ohio in 1858. He ran it for the rest of his life.',
      'In the Civil War the B&O lay along the border, and Confederate raiders tore it up again and again. Garrett kept it running for the Union and worked closely with Lincoln. In 1863 the road helped move two army corps to Tennessee in under two weeks.',
      'After the war he pushed the B&O to Chicago and fought the Pennsylvania for western traffic.',
    ],
    accomplishments: ['Kept the B&O open for the Union through the war', 'Reached Chicago in 1874', 'Served as a trustee of the Johns Hopkins bequest'],
    scandals: ['A pay cut on the B&O set off the Great Railroad Strike of 1877 at Martinsburg'],
  },
  {
    id: 'lockwood',
    born: '1820, Norwalk, Connecticut',
    died: '24 February 1872, New York',
    roads: ['Michigan Southern and Northern Indiana', 'Lake Shore'],
    paragraphs: [
      'LeGrand Lockwood was a Wall Street broker. His firm, Lockwood and Company, grew rich selling government bonds during the Civil War, and he served as treasurer of the New York Stock Exchange.',
      'He bought control of the Michigan Southern and the lines along the lake shore, and built a great house at Norwalk.',
      'The gold panic of Black Friday in September 1869 ruined his firm. He had to give up his railroad stocks, and Vanderbilt took the Lake Shore. He died two years later.',
    ],
    accomplishments: ['Controlled the Michigan Southern route to Chicago', 'Built the Lockwood mansion at Norwalk'],
    scandals: ['None of his own. He was the most prominent victim of Gould and Fisk\'s gold corner.'],
  },
  {
    id: 'forbes',
    born: '23 February 1813, Bordeaux, France',
    died: '12 October 1898, Milton, Massachusetts',
    roads: ['Michigan Central', 'Chicago, Burlington and Quincy'],
    paragraphs: [
      'John Murray Forbes went to Canton as a teenager to work for Russell and Company in the China trade, and came home rich. In 1846 he and other Boston investors bought the unfinished Michigan Central from the state of Michigan.',
      'He ran it and the Burlington with Boston caution: little debt, steady dividends, and as few fights as possible. He disliked speculators and preferred pools to rate wars.',
      'He was an abolitionist. He met John Brown, and in the war he helped raise the 54th Massachusetts.',
    ],
    accomplishments: ['Bought the Michigan Central and carried it to Chicago in 1852', 'Built up the Chicago, Burlington and Quincy'],
    scandals: ['Spared any of note. Rivals called the Boston men slow.'],
  },
  {
    id: 'gould',
    born: '27 May 1836, Roxbury, New York',
    died: '2 December 1892, New York',
    roads: ['Erie', 'Union Pacific', 'Missouri Pacific', 'Wabash', 'Texas and Pacific'],
    paragraphs: [
      'Jay Gould was a surveyor and a tanner before he came to Wall Street. He joined the Erie board in 1867 and with Fisk and Drew defeated Vanderbilt in the Erie War. He was president of the Erie from 1868 to 1872.',
      'With Fisk he tried to corner gold in 1869. The government sold gold, the price collapsed on Black Friday, and many brokers were ruined. He was finally put out of the Erie by its English shareholders.',
      'He went on to control the Union Pacific, much of the southwest\'s railroads, Western Union and the New York elevated lines. He was the most hated man in America and one of the richest.',
    ],
    accomplishments: ['Ran the Erie from 1868 to 1872', 'Later built a southwestern railroad system and controlled Western Union'],
    scandals: ['Printed Erie stock in the Erie War of 1868', 'Bribed New York legislators with the help of Boss Tweed', 'Tried to corner gold, causing Black Friday, September 1869'],
  },
  {
    id: 'fisk',
    born: '1 April 1835, Pownal, Vermont',
    died: '7 January 1872, New York',
    roads: ['Erie'],
    paragraphs: [
      'James Fisk was a peddler and a circus hand before he sold dry goods for Jordan Marsh in Boston, making a fortune in cotton during the Civil War. Daniel Drew brought him to Wall Street.',
      'He joined Gould on the Erie board in 1867 and was the showman of the pair. He bought Pike\'s Opera House and put the Erie offices in it, wore a colonel\'s uniform at the head of the Ninth Regiment, and was called Jubilee Jim.',
      'He quarrelled with Edward Stokes over the actress Josie Mansfield. Stokes shot him on the stairs of the Grand Central Hotel on 6 January 1872, and he died the next day.',
    ],
    accomplishments: ['Ran the Erie\'s steamboats and its public face'],
    scandals: ['The Erie War of 1868', 'The gold corner of Black Friday, 1869', 'His affair with Josie Mansfield, which got him killed'],
  },
  {
    id: 'scott',
    born: '28 December 1823, Fort Loudon, Pennsylvania',
    died: '21 May 1881, Darby, Pennsylvania',
    roads: ['Pennsylvania', 'Union Pacific', 'Texas and Pacific'],
    paragraphs: [
      'Thomas A. Scott rose through the Pennsylvania Railroad from station agent to vice-president. In 1861 he became Assistant Secretary of War and ran the Union\'s military railroads. He gave the young Andrew Carnegie his start.',
      'He was the Pennsylvania\'s political fixer and Thomson\'s partner in schemes reaching west and south. He was briefly president of the Union Pacific and promoted the Texas and Pacific. He succeeded Thomson as president of the Pennsylvania in 1874.',
      'The Great Strike of 1877 came to Pittsburgh on his road. The militia fired on the crowd, and the mob burned the Pennsylvania\'s yards.',
    ],
    accomplishments: ['Ran the Union\'s military railroads in 1861 and 1862', 'President of the Pennsylvania, 1874 to 1880'],
    scandals: ['Lobbied Congress hard for a Texas and Pacific subsidy', 'His road\'s response to the 1877 strike at Pittsburgh'],
  },
  {
    id: 'wh-vanderbilt',
    born: '8 May 1821, New Brunswick, New Jersey',
    died: '8 December 1885, New York',
    roads: ['New York Central', 'Lake Shore and Michigan Southern', 'Michigan Central', 'Canada Southern'],
    paragraphs: [
      'William Henry Vanderbilt was the son the Commodore thought a dullard and sent to farm on Staten Island. He proved himself by putting the bankrupt Staten Island Railway back on its feet, and his father brought him into the Harlem and the Central.',
      'He inherited most of his father\'s fortune in 1877 and roughly doubled it in eight years, mostly by running the roads well and avoiding wars he could not win.',
      'Asked in 1882 whether he ran his trains for the public, he was reported to answer "The public be damned." He said he never said it.',
    ],
    accomplishments: ['Doubled the Vanderbilt fortune', 'Held the New York Central system together after his father\'s death'],
    scandals: ['"The public be damned," as the papers reported it in 1882'],
  },
];

export const BIOGRAPHIES: Biography[] = [...AMERICAN, ...BRITISH_BIOGRAPHIES];

export const biographyOf = (id: string) => BIOGRAPHIES.find((b) => b.id === id);
