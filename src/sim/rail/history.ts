import { JAPANESE_HISTORIES } from './historyJapan';
import { INTEREST_HISTORIES } from './historyBritain';
import { GERMAN_HISTORIES } from './historyGermany';
import { SOUTH_HISTORIES } from './historySouth';
// The real companies behind the scenarios' railroads: who started them, and
// what became of them, for the Company History at the head of a road's log.
// Dates run past the end of a game on purpose: this is the record as it was,
// whatever the player does with the road.

export interface RoadHistory {
  /** The men (and now and then the state or the city) who got the road going. */
  founders?: string;
  /** Year and event, oldest first. */
  milestones: [number, string][];
}

const H: Record<string, RoadHistory> = {
  // Indiana, 1840
  'madison-indianapolis': {
    founders: 'The State of Indiana, under the Mammoth Internal Improvement Act of 1836, and taken over by Madison men when the state went broke.',
    milestones: [
      [1836, 'Begun by the state as the first of its railroads, from the Ohio River at Madison to the new capital.'],
      [1838, 'The first train in Indiana runs out of North Madison, in November.'],
      [1841, 'The cut up the river bluff behind Madison is finished. At 5.89%, it is the steepest grade on any standard-gauge main line in America.'],
      [1842, 'The bankrupt state hands the road to a private company to finish.'],
      [1847, 'Reaches Indianapolis in October, the first railroad into the capital.'],
      [1866, 'Merged with the Jeffersonville Railroad as the Jeffersonville, Madison and Indianapolis, later part of the Pennsylvania system.'],
      [1868, 'The engine Reuben Wells is built to work the Madison incline without cogs or ropes.'],
    ],
  },
  'lawrenceburg-indianapolis': {
    founders: 'Lawrenceburg and Dearborn County merchants, eager to beat Madison to the capital.',
    milestones: [
      [1832, 'Chartered, among the first railroad charters granted in Indiana.'],
      [1848, 'Revived as the Lawrenceburg and Upper Mississippi Railroad.'],
      [1853, 'Opens to Indianapolis and becomes the Indianapolis and Cincinnati Railroad.'],
      [1867, 'Grows into the Indianapolis, Cincinnati and Lafayette.'],
      [1889, 'Folded into the "Big Four", the Cleveland, Cincinnati, Chicago and St. Louis, a New York Central road.'],
    ],
  },
  'erie-kalamazoo': {
    founders: 'Promoters of Adrian, Michigan, and of Port Lawrence, the village that became Toledo.',
    milestones: [
      [1833, 'Chartered by the Territory of Michigan, to run from the Maumee to the Kalamazoo River.'],
      [1835, 'In the Toledo War, Ohio and Michigan call out their militias over the strip of land the road runs through.'],
      [1836, 'Opens from Toledo to Adrian with horse-drawn cars, the first railroad in the Old Northwest.'],
      [1837, 'Its first steam engine, the Adrian, goes into service.'],
      [1849, 'Leased to the Michigan Southern. The lease ran on for more than a century.'],
    ],
  },
  'michigan-southern': {
    founders: 'Begun by the State of Michigan and bought in 1846 by New York investors led by the brothers Elisha C. and Edwin C. Litchfield.',
    milestones: [
      [1837, 'The state lays out its Southern Railroad from Monroe toward the Lake Michigan shore.'],
      [1843, 'Reaches Hillsdale, and stops there for want of money.'],
      [1846, 'Sold by the state to a private company for $500,000.'],
      [1852, 'Enters Chicago in February by way of the Northern Indiana, the first eastern line in, three months ahead of the Michigan Central.'],
      [1855, 'Merged with the Northern Indiana as the Michigan Southern and Northern Indiana.'],
      [1869, 'Becomes the core of the Lake Shore and Michigan Southern, soon a Vanderbilt road.'],
    ],
  },

  // New York, 1853
  'albany-schenectady': {
    founders: 'Stephen Van Rensselaer III, the last patroon of Rensselaerswyck, and the geologist George W. Featherstonhaugh.',
    milestones: [
      [1826, 'Chartered as the Mohawk and Hudson Railroad, the first railroad chartered in New York State.'],
      [1831, 'The DeWitt Clinton pulls the first train in August, and the line opens in September, with inclined planes at both ends. John B. Jervis is the engineer.'],
      [1847, 'Renamed the Albany and Schenectady.'],
      [1853, 'One of the ten roads joined as the New York Central.'],
    ],
  },
  'schenectady-troy': {
    founders: 'The City of Troy, which paid for the road itself to keep the western trade from going to Albany.',
    milestones: [
      [1836, 'Chartered.'],
      [1842, 'Opens, owned and run by the city.'],
      [1853, 'Sold into the New York Central consolidation.'],
    ],
  },
  'utica-schenectady': {
    founders: 'Erastus Corning, Albany iron merchant and politician, its president from the start.',
    milestones: [
      [1833, 'Chartered, on condition it carry no freight in competition with the Erie Canal.'],
      [1836, 'Opens along the Mohawk in August.'],
      [1844, 'Allowed to carry freight, so long as it pays the canal tolls.'],
      [1853, 'Its charter carries on as the New York Central, with Corning as president.'],
    ],
  },
  'syracuse-utica': {
    founders: 'Utica and Syracuse merchants, with Albany money behind them.',
    milestones: [
      [1836, 'Chartered.'],
      [1839, 'Opens by way of Rome in July, paying the state the canal tolls on what it carries.'],
      [1853, 'Joins the New York Central consolidation.'],
    ],
  },
  'rochester-syracuse': {
    founders: 'Formed from the Auburn and Syracuse and the Auburn and Rochester, the roads of the Finger Lakes towns.',
    milestones: [
      [1838, 'The Auburn and Syracuse opens.'],
      [1841, 'The Auburn and Rochester completes the line around the lakes.'],
      [1850, 'The two merge as the Rochester and Syracuse.'],
      [1853, 'The Direct Road by Lyons opens, and the company joins the New York Central.'],
    ],
  },
  'buffalo-rochester': {
    founders: 'Formed from the Tonawanda Railroad of Rochester and the Attica and Buffalo.',
    milestones: [
      [1832, 'The Tonawanda Railroad is chartered at Rochester.'],
      [1837, 'It opens from Rochester to Batavia.'],
      [1842, 'The Attica and Buffalo closes the last gap to Lake Erie.'],
      [1850, 'The roads merge as the Buffalo and Rochester.'],
      [1853, 'Joins the New York Central.'],
    ],
  },
  'lockport-niagara': {
    milestones: [
      [1834, 'The first Lockport and Niagara Falls Railroad is chartered. It runs horse cars on strap rails.'],
      [1850, 'Reorganized to reach Rochester.'],
      [1852, 'Opens from Rochester to the Falls by Lockport.'],
      [1853, 'Joins the New York Central.'],
    ],
  },
  'hudson-river': {
    founders: 'James Boorman, New York merchant and its first president, with Poughkeepsie men. John B. Jervis is chief engineer.',
    milestones: [
      [1846, 'Chartered, over the howls of the river steamboat men.'],
      [1851, 'Opens through to East Albany in October, along the water level all the way.'],
      [1864, 'Cornelius Vanderbilt takes control.'],
      [1869, 'Merged with the New York Central as the New York Central and Hudson River.'],
    ],
  },
  harlem: {
    founders: 'John Mason, banker and president of the Chemical Bank.',
    milestones: [
      [1831, 'Chartered.'],
      [1832, 'Horse cars begin running on Fourth Avenue in November, one of the first street railways in the world.'],
      [1852, 'Reaches Chatham to meet the Western Railroad.'],
      [1863, 'Cornelius Vanderbilt buys control, then corners the stock and breaks the bears who sold it short.'],
      [1871, 'Grand Central Depot opens on the Harlem\'s land at 42nd Street.'],
    ],
  },
  'troy-greenbush': {
    milestones: [
      [1845, 'Chartered and opened along the east bank of the Hudson.'],
      [1851, 'Leased to the Hudson River Railroad as its way into Troy.'],
    ],
  },
  'rensselaer-saratoga': {
    founders: 'Troy merchants, to put their city on the road to the springs and the north.',
    milestones: [
      [1832, 'Chartered.'],
      [1835, 'Opens from Troy to Ballston Spa, over a long wooden bridge across the Hudson.'],
      [1862, 'Sparks from an engine set its bridge alight and start the Great Fire of Troy.'],
      [1871, 'Leased to the Delaware and Hudson Canal Company.'],
    ],
  },
  'saratoga-schenectady': {
    milestones: [
      [1831, 'Chartered.'],
      [1832, 'Opens in July, carrying the summer crowds to Saratoga Springs.'],
      [1851, 'Leased to the Rensselaer and Saratoga.'],
    ],
  },
  'watertown-rome': {
    milestones: [
      [1832, 'Chartered, and then left on paper for fifteen years.'],
      [1851, 'Opens to Watertown.'],
      [1861, 'Becomes the Rome, Watertown and Ogdensburg.'],
      [1891, 'Leased to the New York Central.'],
    ],
  },
  'oswego-syracuse': {
    milestones: [
      [1839, 'Chartered.'],
      [1848, 'Opens from the Lake Ontario port of Oswego to Syracuse.'],
      [1869, 'Leased to the Delaware, Lackawanna and Western.'],
    ],
  },
  'buffalo-niagara': {
    milestones: [
      [1834, 'Chartered.'],
      [1837, 'Opens from Buffalo to Niagara Falls.'],
      [1855, 'Joins the New York Central.'],
    ],
  },
  'buffalo-state-line': {
    milestones: [
      [1849, 'Chartered, to carry the lake shore line from Buffalo to the Pennsylvania border.'],
      [1852, 'Opens in January.'],
      [1853, 'In the Erie Gauge War, the people of Erie tear up the tracks rather than lose the break of gauge in their town.'],
      [1867, 'Merged with the Erie and North East as the Buffalo and Erie.'],
      [1869, 'Joins the Lake Shore and Michigan Southern.'],
    ],
  },
  'erie-northeast': {
    milestones: [
      [1842, 'Chartered in Pennsylvania, across the narrow strip of the state on Lake Erie.'],
      [1852, 'Opens, on a six-foot gauge that makes every through passenger change cars at Erie.'],
      [1853, 'Changing the gauge sets off the "Peanut War," and the town\'s mob burns bridges and pulls up track for weeks.'],
      [1867, 'Merged with the Buffalo and State Line as the Buffalo and Erie.'],
    ],
  },
  cpa: {
    founders: 'Alfred Kelley, the father of Ohio\'s canals, is its president, with Amasa Stone, builder and later president.',
    milestones: [
      [1848, 'Chartered.'],
      [1852, 'Opens from Cleveland to the Pennsylvania line in November.'],
      [1869, 'Becomes part of the Lake Shore and Michigan Southern.'],
      [1876, 'Stone\'s iron bridge at Ashtabula gives way under a train in a December blizzard, killing 92.'],
    ],
  },
  erie: {
    founders: 'Eleazar Lord, its first president, with the merchants of New York\'s Southern Tier.',
    milestones: [
      [1832, 'Chartered as the New York and Erie, to give the southern counties a road of their own.'],
      [1851, 'Opens from Piermont on the Hudson to Dunkirk on Lake Erie, the longest railroad in the world. Daniel Webster rides the opening train in a rocking chair on a flatcar.'],
      [1859, 'Bankrupt, and reorganized in 1861 as the Erie Railway.'],
      [1868, 'In the Erie War, Daniel Drew, Jim Fisk and Jay Gould print new stock faster than Vanderbilt can buy it, and flee to New Jersey with the proceeds.'],
      [1880, 'Its six-foot gauge is finally narrowed to standard.'],
    ],
  },
  'buffalo-nyc': {
    milestones: [
      [1851, 'Chartered, to give the broad-gauge Erie its own way into Buffalo.'],
      [1852, 'Opens from Hornellsville to Buffalo by Attica.'],
      [1857, 'Reorganized as the Buffalo, New York and Erie.'],
      [1863, 'Leased to the Erie.'],
    ],
  },
  western: {
    founders: 'Boston merchants, with the Commonwealth of Massachusetts as its largest shareholder, and George Washington Whistler, father of the painter, as engineer.',
    milestones: [
      [1833, 'Chartered, to carry Boston\'s trade over the Berkshires to the Hudson.'],
      [1839, 'Opens from Worcester to Springfield.'],
      [1841, 'Opens through to Greenbush, opposite Albany, the first railroad over a range of mountains in America.'],
      [1841, 'A head-on collision near Chester leads the company to write the first rules for running trains on time by the clock.'],
      [1867, 'Merged with the Boston and Worcester as the Boston and Albany.'],
    ],
  },
  'boston-worcester': {
    milestones: [
      [1831, 'Chartered, one of the three first railroads out of Boston.'],
      [1835, 'Opens to Worcester in July.'],
      [1867, 'Merged with the Western as the Boston and Albany, later leased to the New York Central.'],
    ],
  },
  'hartford-new-haven': {
    milestones: [
      [1833, 'Chartered.'],
      [1839, 'Opens from New Haven to Hartford.'],
      [1844, 'Reaches Springfield and the Western Railroad.'],
      [1872, 'Merged with the New York and New Haven as the New York, New Haven and Hartford.'],
    ],
  },
  'new-haven': {
    founders: 'Robert Schuyler, its president, who also ran the Illinois Central.',
    milestones: [
      [1844, 'Chartered.'],
      [1848, 'Opens in December, running into New York over the Harlem\'s tracks.'],
      [1853, 'A train runs through an open drawbridge at Norwalk in May, killing 46.'],
      [1854, 'Schuyler is found to have issued some two million dollars of forged stock, and flees to Europe.'],
      [1872, 'Merged with the Hartford and New Haven as the New York, New Haven and Hartford.'],
    ],
  },

  // The Pacific race, 1864
  'chicago-north-western': {
    founders: 'William B. Ogden, Chicago\'s first mayor and its leading railroad man.',
    milestones: [
      [1859, 'Organized out of the bankrupt Chicago, St. Paul and Fond du Lac.'],
      [1864, 'Takes in the Galena and Chicago Union, Chicago\'s first railroad.'],
      [1867, 'Reaches Council Bluffs, the first line from Chicago to meet the Union Pacific.'],
    ],
  },
  'cedar-rapids-missouri': {
    founders: 'John I. Blair, New Jersey financier and town-builder.',
    milestones: [
      [1860, 'Chartered to carry the line on across Iowa from Cedar Rapids.'],
      [1862, 'Leased to the Galena and Chicago Union, soon the North Western.'],
      [1867, 'Reaches Council Bluffs on the Missouri, and Blair founds towns along it every few miles.'],
    ],
  },
  'chicago-milwaukee': {
    milestones: [
      [1851, 'The first of its companies is chartered to build along the lake shore.'],
      [1855, 'Through trains run between Chicago and Milwaukee.'],
      [1863, 'The Illinois and Wisconsin companies merge as the Chicago and Milwaukee.'],
      [1866, 'Leased to the Chicago and North Western.'],
    ],
  },
  'rock-island': {
    founders: 'Henry Farnam, engineer, and Joseph Sheffield, contractor, both of New Haven.',
    milestones: [
      [1847, 'Chartered as the Rock Island and La Salle.'],
      [1852, 'Renamed the Chicago and Rock Island. Its first train runs to Joliet in October.'],
      [1854, 'Reaches Rock Island in February, the first railroad from the East to the Mississippi.'],
      [1856, 'Opens the first railroad bridge across the Mississippi. Weeks later the steamboat Effie Afton hits it and burns.'],
      [1857, 'Abraham Lincoln defends the bridge in court against the river men.'],
      [1866, 'Becomes the Chicago, Rock Island and Pacific.'],
    ],
  },
  cbq: {
    founders: 'John Murray Forbes of Boston, with his partner James F. Joy of Detroit.',
    milestones: [
      [1849, 'Chartered as the Aurora Branch Railroad, twelve miles of track.'],
      [1856, 'Reaches the Mississippi at Burlington and at Quincy, and is renamed the Chicago, Burlington and Quincy.'],
      [1901, 'Bought by James J. Hill for his Great Northern and Northern Pacific.'],
    ],
  },
  'burlington-missouri': {
    founders: 'John Murray Forbes and his Boston friends, with Charles E. Perkins as its rising manager.',
    milestones: [
      [1852, 'Chartered to build across southern Iowa.'],
      [1856, 'Granted federal land along its route.'],
      [1869, 'Reaches the Missouri River and the Union Pacific.'],
      [1870, 'Its Nebraska company reaches Lincoln.'],
      [1872, 'Merged into the Chicago, Burlington and Quincy.'],
    ],
  },
  'hannibal-st-joseph': {
    founders: 'Robert M. Stewart, later governor of Missouri. It was first planned at a meeting in the Hannibal office of John M. Clemens, Mark Twain\'s father.',
    milestones: [
      [1847, 'Chartered.'],
      [1859, 'Completed in February, the first railroad across Missouri.'],
      [1860, 'Carries the mail to St. Joseph for the Pony Express.'],
      [1862, 'Mail is sorted on board its trains, the first railway post office in America.'],
      [1883, 'Bought by the Burlington.'],
    ],
  },
  'pacific-of-missouri': {
    founders: 'Thomas Allen, St. Louis promoter and its first president.',
    milestones: [
      [1849, 'Chartered.'],
      [1851, 'Ground is broken at St. Louis on the Fourth of July.'],
      [1852, 'Runs the first locomotive west of the Mississippi in December.'],
      [1855, 'The Gasconade bridge collapses under the opening excursion to Jefferson City, killing 31, the chief engineer among them.'],
      [1865, 'Reaches Kansas City.'],
      [1876, 'Reorganized as the Missouri Pacific, soon Jay Gould\'s.'],
    ],
  },
  'north-missouri': {
    founders: 'Isaac H. Sturgeon, of St. Louis, its president.',
    milestones: [
      [1851, 'Chartered.'],
      [1861, 'Confederate raiders burn its bridges and wreck its trains through the first year of the war.'],
      [1872, 'Becomes the St. Louis, Kansas City and Northern, and in 1879 part of the Wabash.'],
    ],
  },
  'chicago-alton': {
    founders: 'Alton promoters, and from 1864 Timothy B. Blackstone, president for thirty-five years.',
    milestones: [
      [1847, 'Chartered as the Alton and Sangamon.'],
      [1852, 'Opens from Alton to Springfield.'],
      [1859, 'George Pullman fits out his first sleeping cars in two of its coaches.'],
      [1861, 'Reorganized as the Chicago and Alton.'],
      [1865, 'Carries Abraham Lincoln\'s funeral train on its last leg, to Springfield.'],
    ],
  },
  'illinois-central': {
    founders: 'Robert Schuyler of New York, its first president, on a land grant won by Senator Stephen A. Douglas.',
    milestones: [
      [1850, 'Congress gives it 2.6 million acres, the first federal land grant to a railroad.'],
      [1851, 'Chartered by Illinois in February.'],
      [1856, 'All 705 miles open, the longest railroad in the world.'],
      [1857, 'George B. McClellan is its chief engineer, and Abraham Lincoln is among its lawyers.'],
    ],
  },
  'dubuque-sioux-city': {
    milestones: [
      [1856, 'Chartered as the Dubuque and Pacific, to cross Iowa from the Mississippi.'],
      [1860, 'Reorganized as the Dubuque and Sioux City.'],
      [1867, 'Leased to the Illinois Central.'],
    ],
  },
  'milwaukee-st-paul': {
    founders: 'Alexander Mitchell, Milwaukee banker, with Russell Sage among the New York money.',
    milestones: [
      [1863, 'Organized out of the wreck of the La Crosse and Milwaukee.'],
      [1867, 'Reaches St. Paul and buys the Milwaukee and Prairie du Chien.'],
      [1874, 'Renamed the Chicago, Milwaukee and St. Paul.'],
    ],
  },
  'union-pacific': {
    founders: 'Thomas C. Durant, its vice-president, and Oakes Ames, congressman and shovel-maker, through the Crédit Mobilier.',
    milestones: [
      [1862, 'Chartered by Congress under the Pacific Railway Act, signed by Lincoln on July 1.'],
      [1863, 'Ground is broken at Omaha in December.'],
      [1866, 'Grenville Dodge is made chief engineer, and the Casement brothers\' gangs lay a mile or more a day across Nebraska.'],
      [1869, 'Meets the Central Pacific at Promontory Summit, Utah, on May 10.'],
      [1872, 'In the Crédit Mobilier scandal, its construction company is found to have bought congressmen with its stock.'],
    ],
  },
  'central-pacific': {
    founders: 'Theodore Judah, engineer, and the Big Four of Sacramento, Leland Stanford, Collis P. Huntington, Mark Hopkins and Charles Crocker.',
    milestones: [
      [1861, 'Incorporated in June, on Judah\'s survey over the Sierra Nevada.'],
      [1863, 'Ground is broken at Sacramento in January, and Judah dies of fever in November after quarreling with the Four.'],
      [1865, 'Crocker begins hiring Chinese workers, who soon make up most of its force.'],
      [1867, 'The Summit Tunnel is holed through the granite of the Sierra.'],
      [1869, 'Meets the Union Pacific at Promontory Summit on May 10.'],
    ],
  },
  'sacramento-valley': {
    founders: 'San Francisco and Sacramento men, with Theodore Judah as engineer.',
    milestones: [
      [1852, 'Incorporated, the first railroad company in California.'],
      [1856, 'Opens from Sacramento to Folsom in February.'],
      [1865, 'Bought by the Central Pacific\'s men.'],
    ],
  },
  'sf-san-jose': {
    founders: 'Peter Donahue and Henry M. Newhall, of San Francisco.',
    milestones: [
      [1860, 'Incorporated.'],
      [1864, 'Opens from San Francisco to San Jose in January.'],
      [1870, 'Passes to the Southern Pacific.'],
    ],
  },
  'kansas-pacific': {
    founders: 'Leavenworth promoters, later Samuel Hallett and John C. Frémont, then St. Louis and Philadelphia money.',
    milestones: [
      [1855, 'Chartered as the Leavenworth, Pawnee and Western.'],
      [1863, 'Becomes the Union Pacific, Eastern Division.'],
      [1867, 'Reaches Abilene, where Joseph McCoy builds stockyards for the Texas cattle drives. William F. Cody hunts buffalo to feed its builders and earns his name.'],
      [1869, 'Renamed the Kansas Pacific.'],
      [1870, 'Completed to Denver in August.'],
      [1880, 'Jay Gould merges it into the Union Pacific.'],
    ],
  },
  'central-branch': {
    founders: 'Senator Samuel C. Pomeroy of Kansas and Atchison promoters.',
    milestones: [
      [1859, 'Chartered as the Atchison and Pike\'s Peak.'],
      [1866, 'Renamed the Central Branch of the Union Pacific, with a federal land grant for one hundred miles.'],
      [1867, 'The hundred miles are built, and no more.'],
      [1880, 'Passes to Jay Gould\'s Missouri Pacific.'],
    ],
  },
  'atchison-topeka-santa-fe': {
    founders: 'Cyrus K. Holliday, lawyer and founder of Topeka.',
    milestones: [
      [1859, 'Holliday writes and wins its charter as the Atchison and Topeka Railroad in February.'],
      [1863, '"And Santa Fe" is added to the name, along with a land grant.'],
      [1868, 'Ground is broken at Topeka.'],
      [1872, 'Reaches the Colorado line, just in time to claim its land grant.'],
      [1876, 'Fred Harvey opens his first eating house on the line.'],
      [1878, 'Wins Raton Pass from the Denver and Rio Grande with armed crews.'],
      [1880, 'Reaches Santa Fe in February.'],
    ],
  },
  'northern-pacific': {
    founders: 'Josiah Perham of Boston, its first president, later Jay Cooke, and then Henry Villard.',
    milestones: [
      [1864, 'Chartered by Congress on July 2, with the largest land grant ever made.'],
      [1870, 'Jay Cooke takes up its bonds and starts building west from Duluth.'],
      [1873, 'Cooke\'s bank fails in September over the road\'s bonds, setting off the Panic of 1873.'],
      [1883, 'Henry Villard drives the last spike at Gold Creek, Montana, in September.'],
    ],
  },

  // Railway Mania, 1844
  'london-birmingham': {
    founders: 'George Carr Glyn, banker, as its chairman and Robert Stephenson as engineer.',
    milestones: [
      [1833, 'Its Act passes Parliament.'],
      [1837, 'The first section opens from Euston, through the great Doric arch.'],
      [1838, 'Opens throughout in September, after the long fight to dig the Kilsby Tunnel through quicksand.'],
      [1846, 'Merged with the Grand Junction and the Manchester and Birmingham as the London and North Western, the largest company in the world.'],
    ],
  },
  'grand-junction': {
    founders: 'Liverpool and Birmingham men, with Joseph Locke as engineer, after George Stephenson.',
    milestones: [
      [1833, 'Its Act passes Parliament.'],
      [1837, 'Opens on July 4 from Birmingham to Warrington, the first trunk railway in the world.'],
      [1843, 'Moves its works to a green field at Crewe and builds a town round it.'],
      [1845, 'Absorbs the Liverpool and Manchester.'],
      [1846, 'Merged into the London and North Western.'],
    ],
  },
  'liverpool-manchester': {
    founders: 'Joseph Sandars and Henry Booth, Liverpool merchants, with George Stephenson as engineer.',
    milestones: [
      [1826, 'Its Act passes at the second attempt.'],
      [1829, 'At the Rainhill Trials, Stephenson\'s Rocket wins the prize for the best engine.'],
      [1830, 'Opens on September 15, the first railway between two cities worked wholly by steam. William Huskisson MP is run down by the Rocket on the opening day.'],
      [1845, 'Absorbed by the Grand Junction.'],
    ],
  },
  'north-union': {
    milestones: [
      [1834, 'Formed from the Wigan Branch and the Preston and Wigan, the first amalgamation of railways sanctioned by Parliament.'],
      [1838, 'Opens to Preston.'],
      [1844, 'Takes in the Bolton and Preston, which reaches it at Euxton by way of Chorley.'],
      [1846, 'Bought jointly by the Grand Junction and the Manchester and Bolton, later the North Western and the Lancashire and Yorkshire.'],
    ],
  },
  'manchester-bolton': {
    milestones: [
      [1831, 'The Manchester, Bolton and Bury Canal company gets its Act to build a railway beside its canal.'],
      [1838, 'Opens from Salford to Bolton in May.'],
      [1846, 'Joins the Manchester and Leeds, soon the Lancashire and Yorkshire.'],
    ],
  },
  'lancaster-preston': {
    milestones: [
      [1837, 'Its Act passes.'],
      [1840, 'Opens in June.'],
      [1842, 'Leased to the Lancaster Canal, which then feuds with the Lancaster and Carlisle over through trains.'],
      [1849, 'Taken over by the Lancaster and Carlisle.'],
    ],
  },
  'preston-wyre': {
    founders: 'Sir Peter Hesketh-Fleetwood, who built the port and town of Fleetwood at its end.',
    milestones: [
      [1835, 'Its Act passes.'],
      [1840, 'Opens to Fleetwood, for a while the way to Scotland by rail and steamer.'],
      [1849, 'Taken jointly by the Lancashire and Yorkshire and the London and North Western.'],
    ],
  },
  'manchester-birmingham': {
    milestones: [
      [1837, 'Its Act passes.'],
      [1840, 'The great brick viaduct over the Mersey at Stockport is finished.'],
      [1842, 'Opens to Crewe and the Grand Junction.'],
      [1846, 'Merged into the London and North Western.'],
    ],
  },
  'chester-birkenhead': {
    milestones: [
      [1837, 'Its Act passes.'],
      [1840, 'Opens in September, to the ferries across the Mersey to Liverpool.'],
      [1860, 'Taken jointly by the Great Western and the London and North Western.'],
    ],
  },
  midland: {
    founders: 'George Hudson, the "Railway King", who put the merger together.',
    milestones: [
      [1844, 'Formed on May 10 from the North Midland, the Midland Counties and the Birmingham and Derby Junction, run from Derby.'],
      [1845, 'Snatches the Bristol and Gloucester and the Birmingham and Gloucester from under the Great Western.'],
      [1868, 'Opens its own London terminus at St Pancras.'],
      [1875, 'Abolishes second class and puts third-class passengers in cushioned seats.'],
      [1876, 'Opens the Settle and Carlisle line over the Pennines to Scotland.'],
    ],
  },
  'york-north-midland': {
    founders: 'George Hudson, linen draper and Lord Mayor of York, its chairman.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1839, 'Opens from York.'],
      [1849, 'Hudson\'s own shareholders expose his false accounts and he falls.'],
      [1854, 'Merged into the North Eastern Railway.'],
    ],
  },
  'hull-selby': {
    milestones: [
      [1836, 'Its Act passes.'],
      [1840, 'Opens in July, carrying Hull\'s trade inland.'],
      [1845, 'Leased to the York and North Midland and the Manchester and Leeds.'],
      [1872, 'Absorbed by the North Eastern.'],
    ],
  },
  'great-north-england': {
    milestones: [
      [1836, 'Its Act passes.'],
      [1841, 'Opens from Darlington to York.'],
      [1846, 'Bought by George Hudson\'s Newcastle and Darlington Junction.'],
      [1854, 'Part of the North Eastern.'],
    ],
  },
  'newcastle-darlington': {
    founders: 'George Hudson.',
    milestones: [
      [1842, 'Its Act passes.'],
      [1844, 'Opens on June 18, when the first train from London runs through to the Tyne in a day.'],
      [1846, 'Becomes the York and Newcastle, then in 1847 the York, Newcastle and Berwick.'],
      [1854, 'Merged into the North Eastern.'],
    ],
  },
  brandling: {
    founders: 'The brothers Robert William and John Brandling, Gosforth coal owners.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1839, 'Opens from Gateshead to South Shields and Sunderland.'],
      [1845, 'Bought by George Hudson for his line to Newcastle.'],
    ],
  },
  'stockton-darlington': {
    founders: 'Edward Pease, Quaker wool merchant of Darlington, with George Stephenson as engineer.',
    milestones: [
      [1821, 'Its Act passes.'],
      [1825, 'Opens on September 27, with Locomotion No. 1, the first public railway to use steam engines.'],
      [1830, 'Its owners found Middlesbrough to ship coal.'],
      [1863, 'Merged into the North Eastern.'],
    ],
  },
  'newcastle-carlisle': {
    milestones: [
      [1829, 'Its Act passes, at first forbidding steam engines to please the landowners.'],
      [1838, 'Opens throughout, the first railway across Britain from sea to sea.'],
      [1862, 'Merged into the North Eastern.'],
    ],
  },
  'manchester-leeds': {
    founders: 'Manchester and Rochdale men, with George Stephenson as engineer.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1841, 'Opens throughout through the Summit Tunnel, at over a mile and a half the longest railway tunnel in the world.'],
      [1847, 'Renamed the Lancashire and Yorkshire Railway.'],
    ],
  },
  'great-western': {
    founders: 'Bristol merchants, with Isambard Kingdom Brunel, aged 27, as engineer.',
    milestones: [
      [1835, 'Its Act passes in August.'],
      [1838, 'Opens from Paddington, on Brunel\'s broad gauge of seven feet and a quarter inch.'],
      [1841, 'Opens to Bristol in June, through the Box Tunnel.'],
      [1843, 'Builds its works at Swindon under Daniel Gooch.'],
      [1846, 'The Gauge Act makes the narrow gauge the law for new lines.'],
      [1892, 'The last broad gauge is taken up in May.'],
    ],
  },
  'bristol-exeter': {
    milestones: [
      [1836, 'Its Act passes, with Brunel as the engineer.'],
      [1844, 'Opens to Exeter in May, on the broad gauge.'],
      [1876, 'Merged into the Great Western.'],
    ],
  },
  'bristol-gloucester': {
    milestones: [
      [1839, 'Its Act passes.'],
      [1844, 'Opens on the broad gauge, meeting the narrow gauge at Gloucester, where the chaos of shifting goods is held up to Parliament.'],
      [1845, 'The Midland snatches it from the Great Western.'],
    ],
  },
  'birmingham-gloucester': {
    milestones: [
      [1836, 'Its Act passes.'],
      [1840, 'Opens, including the Lickey Incline at 1 in 37, worked at first by engines bought from Norris of Philadelphia.'],
      [1845, 'Taken by the Midland.'],
    ],
  },
  'south-western': {
    founders: 'Southampton and London men, with Joseph Locke as engineer.',
    milestones: [
      [1834, 'Its Act passes as the London and Southampton.'],
      [1839, 'Renamed the London and South Western.'],
      [1840, 'Opens to Southampton in May.'],
      [1848, 'Opens Waterloo station.'],
    ],
  },
  'london-brighton': {
    founders: 'John Urpeth Rastrick, engineer.',
    milestones: [
      [1837, 'Its Act passes.'],
      [1841, 'Opens in September, over the Ouse Valley Viaduct and through the Clayton Tunnel.'],
      [1846, 'Merged as the London, Brighton and South Coast.'],
    ],
  },
  'south-eastern': {
    founders: 'William Cubitt, engineer.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1843, 'Blasts away the Round Down Cliff with eighteen thousand pounds of gunpowder.'],
      [1844, 'Reaches Dover in February.'],
      [1865, 'A train falls through a bridge at Staplehurst with Charles Dickens aboard.'],
    ],
  },
  'eastern-counties': {
    founders: 'John Braithwaite as engineer, and George Hudson its chairman from 1845.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1843, 'Reaches Colchester, on a gauge of five feet.'],
      [1844, 'Converts to the standard gauge.'],
      [1862, 'Merged into the Great Eastern.'],
    ],
  },
  'yarmouth-norwich': {
    founders: 'Robert Stephenson, engineer.',
    milestones: [
      [1842, 'Its Act passes.'],
      [1844, 'Opens in May, the first railway in Norfolk, and works its single line by electric telegraph.'],
      [1845, 'Merged into the Norfolk Railway.'],
    ],
  },
  'taff-vale': {
    founders: 'Josiah John Guest, ironmaster of Dowlais, as its chairman and Brunel as engineer.',
    milestones: [
      [1836, 'Its Act passes.'],
      [1841, 'Opens from Merthyr Tydfil to Cardiff, to carry iron and coal to the sea.'],
      [1901, 'In the Taff Vale case, the Lords make a trade union pay for a strike, and the Labor Party grows out of the anger.'],
    ],
  },
  'edinburgh-glasgow': {
    founders: 'John Miller, engineer.',
    milestones: [
      [1838, 'Its Act passes.'],
      [1842, 'Opens in February. Trains are hauled up the Cowlairs incline into Glasgow by rope.'],
      [1865, 'Absorbed by the North British.'],
    ],
  },
  'glasgow-ayr': {
    milestones: [
      [1837, 'Its Act passes.'],
      [1840, 'Opens throughout to Ayr.'],
      [1850, 'Becomes the Glasgow and South Western.'],
    ],
  },
  'glasgow-greenock': {
    founders: 'Joseph Locke, engineer.',
    milestones: [
      [1837, 'Its Act passes.'],
      [1841, 'Opens in March, to the Clyde steamers at Greenock.'],
      [1851, 'Absorbed by the Caledonian.'],
    ],
  },

  // The trunk lines, 1865
  'ny-central': {
    founders: 'Erastus Corning, its first president, who put ten roads together.',
    milestones: [
      [1853, 'Formed in July from ten roads between Albany and Buffalo.'],
      [1867, 'Cornelius Vanderbilt stops his Hudson River trains at the river bank in midwinter and takes control.'],
      [1869, 'Merged with the Hudson River as the New York Central and Hudson River.'],
      [1871, 'Grand Central Depot opens in New York.'],
      [1882, 'William H. Vanderbilt tells a reporter, "The public be damned."'],
    ],
  },
  'cleveland-toledo': {
    milestones: [
      [1853, 'Formed from the Junction Railroad and the Toledo, Norwalk and Cleveland.'],
      [1869, 'Part of the Lake Shore and Michigan Southern.'],
    ],
  },
  'michigan-central': {
    founders: 'Begun by the State of Michigan and bought in 1846 by John Murray Forbes, James F. Joy and Erastus Corning.',
    milestones: [
      [1837, 'The state starts its Central Railroad at Detroit.'],
      [1846, 'Sold to the Boston men for two million dollars.'],
      [1852, 'Reaches Chicago in May, three months behind the Michigan Southern.'],
      [1878, 'Falls to the Vanderbilts.'],
    ],
  },
  'great-western-canada': {
    founders: 'Sir Allan MacNab of Hamilton.',
    milestones: [
      [1834, 'Chartered as the London and Gore.'],
      [1845, 'Renamed the Great Western.'],
      [1854, 'Opens from Niagara Falls to Windsor, opposite Detroit.'],
      [1857, 'A train falls through the Desjardins Canal bridge near Hamilton, killing 59.'],
      [1882, 'Merged into the Grand Trunk.'],
    ],
  },
  pennsylvania: {
    founders: 'Philadelphia merchants, with J. Edgar Thomson as chief engineer and from 1852 president.',
    milestones: [
      [1846, 'Chartered in April, to keep Philadelphia\'s western trade from Baltimore.'],
      [1854, 'Opens the Horseshoe Curve and runs through from Philadelphia to Pittsburgh.'],
      [1857, 'Buys the state\'s Main Line of canals and railroads.'],
      [1869, 'Leases the Fort Wayne road for 999 years and reaches Chicago.'],
      [1874, 'Thomson dies, and Thomas A. Scott succeeds him. It is soon the largest corporation in the world.'],
    ],
  },
  'fort-wayne': {
    milestones: [
      [1856, 'Formed from three roads between Pittsburgh and Indiana.'],
      [1858, 'Reaches Chicago in December.'],
      [1869, 'Leased to the Pennsylvania for 999 years.'],
    ],
  },
  'baltimore-ohio': {
    founders: 'Philip E. Thomas and George Brown, Baltimore merchants and bankers.',
    milestones: [
      [1827, 'Chartered in February, the first common carrier railroad in America.'],
      [1828, 'Charles Carroll, last living signer of the Declaration of Independence, lays the first stone on July 4.'],
      [1830, 'Peter Cooper\'s Tom Thumb races a horse, and loses when a belt slips.'],
      [1852, 'Reaches Wheeling on the Ohio in December.'],
      [1858, 'John W. Garrett becomes president, and holds the office for 26 years.'],
      [1861, 'Stonewall Jackson seizes its engines at Martinsburg and drags some over the roads by horse.'],
      [1877, 'A wage cut on the B&O starts the Great Railroad Strike at Martinsburg.'],
    ],
  },
  'central-ohio': {
    milestones: [
      [1847, 'Chartered.'],
      [1854, 'Opens from Columbus to Bellaire, opposite Wheeling.'],
      [1866, 'Leased to the Baltimore and Ohio.'],
    ],
  },
  'northern-central': {
    founders: 'Built on the old Baltimore and Susquehanna, with Simon Cameron of Pennsylvania among its backers.',
    milestones: [
      [1854, 'Formed from the roads between Baltimore, Harrisburg and Sunbury.'],
      [1861, 'Control passes to the Pennsylvania.'],
      [1863, 'Carries Abraham Lincoln toward Gettysburg in November.'],
    ],
  },
  'camden-amboy': {
    founders: 'Robert L. Stevens and Edwin A. Stevens, of Hoboken.',
    milestones: [
      [1830, 'Chartered in February, with a monopoly of the New York to Philadelphia traffic across New Jersey.'],
      [1831, 'Robert Stevens designs the T-rail, and its engine John Bull arrives from England.'],
      [1832, 'Pays the state a transit tax on every passenger, which earns New Jersey the name "the State of Camden and Amboy".'],
      [1871, 'Leased to the Pennsylvania with the rest of the United New Jersey companies.'],
    ],
  },
  pwb: {
    founders: 'Samuel M. Felton, its president from 1851.',
    milestones: [
      [1838, 'Formed from four roads, and runs through from Philadelphia to Baltimore.'],
      [1861, 'Felton hires Allan Pinkerton, who smuggles Lincoln through Baltimore on its night train to his inauguration.'],
      [1881, 'The Pennsylvania outbids the Baltimore and Ohio for it.'],
    ],
  },
  'cleveland-pittsburgh': {
    milestones: [
      [1836, 'Chartered.'],
      [1852, 'Opens from Cleveland to the Ohio River at Wellsville.'],
      [1871, 'Leased to the Pennsylvania.'],
    ],
  },
  ccc: {
    founders: 'Alfred Kelley, its president.',
    milestones: [
      [1836, 'Chartered, and then left idle until 1845.'],
      [1851, 'Opens from Cleveland to Columbus in February.'],
      [1868, 'Becomes the "Bee Line", the Cleveland, Columbus, Cincinnati and Indianapolis.'],
      [1889, 'Joins the Big Four, a New York Central road.'],
    ],
  },
  'little-miami': {
    milestones: [
      [1836, 'Chartered.'],
      [1846, 'Opens from Cincinnati to Springfield. With the Mad River road it reaches Lake Erie in 1848.'],
      [1870, 'Leased to the Pennsylvania.'],
    ],
  },
  'mad-river': {
    milestones: [
      [1832, 'The Mad River and Lake Erie is chartered, the first railroad in Ohio.'],
      [1838, 'Opens its first miles south from Sandusky. Its engine, the Sandusky, is the first in America with a steam whistle.'],
      [1848, 'Reaches Springfield and the Little Miami, the first line from the Ohio River to Lake Erie.'],
      [1858, 'Sold under foreclosure and reorganized as the Sandusky, Dayton and Cincinnati.'],
    ],
  },
  'mansfield-sandusky': {
    milestones: [
      [1836, 'The Mansfield and Sandusky City Railroad is chartered.'],
      [1846, 'Opens from the lake to Mansfield, over the Mad River road\'s track out of Sandusky.'],
      [1851, 'Joined to the Columbus and Lake Erie at Mansfield, reaching Newark.'],
      [1869, 'Leased to the Baltimore and Ohio as the Sandusky, Mansfield and Newark.'],
    ],
  },
  'northern-cross': {
    milestones: [
      [1837, 'Begun by the State of Illinois under its internal improvement act.'],
      [1842, 'Opens from Meredosia to Springfield, worked with mules when the engines fail.'],
      [1847, 'Sold by the state for twenty-one thousand dollars.'],
      [1853, 'Reorganized as the Great Western Railroad of Illinois, to cross the state by Decatur.'],
      [1865, 'Joined to the Toledo, Wabash and Western.'],
    ],
  },
  'galena-chicago': {
    milestones: [
      [1836, 'The Galena and Chicago Union is chartered, and nothing is built.'],
      [1848, 'William Ogden revives it, and the Pioneer hauls the first train out of Chicago, to the Des Plaines.'],
      [1853, 'Reaches Freeport, where the Illinois Central carries its trains on to Galena.'],
      [1864, 'Merged into the Chicago and North Western.'],
    ],
  },
  'detroit-pontiac': {
    milestones: [
      [1834, 'The Detroit and Pontiac is chartered.'],
      [1843, 'Opens to Pontiac, on strap iron, after years of horse cars.'],
      [1855, 'Joined to the Detroit and Milwaukee, with English money, to cross Michigan.'],
      [1858, 'Opens to Grand Haven and the Milwaukee boats.'],
    ],
  },
  'columbus-indianapolis': {
    milestones: [
      [1864, 'Formed from the Columbus, Piqua and Indiana and the Indiana Central.'],
      [1868, 'Becomes the Columbus, Chicago and Indiana Central, soon a Pennsylvania road.'],
    ],
  },
  'indianapolis-cincinnati': {
    milestones: [
      [1848, 'Begun as the Lawrenceburg and Upper Mississippi, on an old 1832 charter route.'],
      [1853, 'Opens to Indianapolis as the Indianapolis and Cincinnati.'],
      [1867, 'Grows into the Indianapolis, Cincinnati and Lafayette.'],
      [1889, 'Folded into the Big Four.'],
    ],
  },
  'terre-haute-alton': {
    milestones: [
      [1854, 'Chartered to link Terre Haute with the Mississippi opposite St. Louis.'],
      [1856, 'Opens across Illinois.'],
      [1862, 'Reorganized as the St. Louis, Alton and Terre Haute.'],
    ],
  },
  'ohio-mississippi': {
    milestones: [
      [1848, 'Chartered, to run from Cincinnati to St. Louis.'],
      [1857, 'Opens throughout, on a six-foot gauge.'],
      [1871, 'Changes to the standard gauge.'],
      [1893, 'Absorbed by the Baltimore and Ohio.'],
    ],
  },
  'boston-providence': {
    milestones: [
      [1831, 'Chartered.'],
      [1835, 'Opens. Its stone Canton Viaduct, built that year, still carries trains.'],
      [1888, 'Leased to the Old Colony.'],
    ],
  },
  'shore-line': {
    milestones: [
      [1848, 'The New Haven and New London is chartered.'],
      [1852, 'Opens along the Connecticut shore.'],
      [1864, 'Reorganized as the Shore Line Railway.'],
      [1870, 'Leased to the New York, New Haven and Hartford.'],
    ],
  },
  'boston-maine': {
    milestones: [
      [1835, 'Chartered, carrying on north from the Andover and Wilmington.'],
      [1845, 'Opens its own line into Boston.'],
      [1887, 'Leases the Boston and Lowell, and soon rules northern New England.'],
    ],
  },
  'boston-lowell': {
    founders: 'Patrick Tracy Jackson, Kirk Boott and the Boston Associates, owners of the Lowell mills.',
    milestones: [
      [1830, 'Chartered in June, to carry cotton to the mills and cloth to Boston.'],
      [1835, 'Opens in June, built to last on stone sleepers.'],
      [1887, 'Leased to the Boston and Maine.'],
    ],
  },
  housatonic: {
    milestones: [
      [1836, 'Chartered.'],
      [1842, 'Opens from Bridgeport up the valley to the Massachusetts line.'],
      [1892, 'Leased to the New York, New Haven and Hartford.'],
    ],
  },
  'grand-trunk': {
    founders: 'Built by the English contractors Peto, Brassey, Jackson and Betts.',
    milestones: [
      [1852, 'Incorporated.'],
      [1853, 'Takes over the line to Portland, Maine, its ice-free winter port.'],
      [1859, 'The Victoria Bridge at Montreal is finished, opened by the Prince of Wales the next year. The line reaches Sarnia, the longest railway in the world.'],
      [1882, 'Absorbs the Great Western of Canada.'],
      [1923, 'Taken over by the government as part of the Canadian National.'],
    ],
  },
  rfp: {
    milestones: [
      [1834, 'Chartered.'],
      [1837, 'Opens from Richmond to Fredericksburg.'],
      [1991, 'Stays independent until it is folded into CSX.'],
    ],
  },
  'virginia-central': {
    milestones: [
      [1836, 'Chartered as the Louisa Railroad.'],
      [1850, 'Renamed the Virginia Central.'],
      [1858, 'Claudius Crozet\'s Blue Ridge Tunnel opens on the state\'s line across the mountains.'],
      [1868, 'Becomes the Chesapeake and Ohio.'],
    ],
  },
  'orange-alexandria': {
    milestones: [
      [1848, 'Chartered.'],
      [1854, 'Reaches Gordonsville and the Virginia Central.'],
      [1861, 'Fought over more than any railroad in the war, through Manassas Junction.'],
    ],
  },
  'south-side': {
    milestones: [
      [1846, 'Chartered.'],
      [1854, 'Opens from Petersburg to Lynchburg.'],
      [1865, 'The last supply line into Petersburg. Grant cuts it on April 2 and Lee leaves the city that night.'],
      [1870, 'Joined by William Mahone into the Atlantic, Mississippi and Ohio, later the Norfolk and Western.'],
    ],
  },
  'norfolk-petersburg': {
    founders: 'William Mahone, engineer and later Confederate general.',
    milestones: [
      [1851, 'Chartered.'],
      [1858, 'Opens, its roadbed laid on a mat of logs across the Great Dismal Swamp.'],
      [1870, 'Part of Mahone\'s Atlantic, Mississippi and Ohio.'],
      [1881, 'Becomes the Norfolk and Western.'],
    ],
  },
  jeffersonville: {
    milestones: [
      [1848, 'Chartered.'],
      [1852, 'Opens from Jeffersonville, opposite Louisville, to Columbus, Indiana.'],
      [1866, 'Merged with the Madison and Indianapolis, later part of the Pennsylvania system.'],
    ],
  },
  'louisville-lexington': {
    milestones: [
      [1847, 'The Louisville and Frankfort is chartered, to meet the old Lexington and Ohio of 1830.'],
      [1851, 'Opens from Louisville to Frankfort.'],
      [1869, 'Combined as the Louisville, Cincinnati and Lexington.'],
      [1881, 'Bought by the Louisville and Nashville.'],
    ],
  },
  'kentucky-central': {
    milestones: [
      [1847, 'Chartered as the Covington and Lexington.'],
      [1854, 'Opens from Covington, opposite Cincinnati, to Lexington.'],
      [1875, 'Reorganized as the Kentucky Central.'],
      [1891, 'Bought by the Louisville and Nashville.'],
    ],
  },
  'milwaukee-prairie': {
    milestones: [
      [1847, 'The Milwaukee and Mississippi is chartered.'],
      [1857, 'Reaches the Mississippi at Prairie du Chien.'],
      [1861, 'Reorganized as the Milwaukee and Prairie du Chien.'],
      [1867, 'Bought by the Milwaukee and St. Paul.'],
    ],
  },
  'detroit-milwaukee': {
    milestones: [
      [1855, 'Formed from the Detroit and Pontiac and the Oakland and Ottawa.'],
      [1858, 'Reaches Grand Haven on Lake Michigan, with steamers across to Milwaukee.'],
      [1882, 'Passes to the Grand Trunk.'],
    ],
  },
};

// The roads of the Reconstruction South, kept apart for length.
for (const [id, h] of Object.entries(SOUTH_HISTORIES)) H[id] ??= h;
for (const [id, h] of Object.entries(GERMAN_HISTORIES)) H[id] ??= h;
for (const [id, h] of Object.entries(JAPANESE_HISTORIES)) H[id] ??= h;
for (const [id, h] of Object.entries(INTEREST_HISTORIES)) H[id] ??= h;

// The same companies under the ids other scenarios give them.
H['western-ma'] = H.western!;
H['ny-new-haven'] = H['new-haven']!;

/** Roads that take a new name in a game, as the New York Central does in 1853. */
const BY_NAME: Record<string, string> = {
  'New York Central Railroad': 'ny-central',
  'New York Central and Hudson River Railroad': 'ny-central',
};

/** The real history behind a road, if it is a real road. */
export function historyOf(id: string, name?: string): RoadHistory | undefined {
  const alias = name ? BY_NAME[name] : undefined;
  return (alias && H[alias]) || H[id];
}

/** Every road with a history, for the tests. */
export const HISTORY_IDS = (): string[] => Object.keys(H);
