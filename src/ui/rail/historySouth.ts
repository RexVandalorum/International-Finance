import type { Biography } from './biographies';
import type { Episode, Figure, RailHistory } from './history';

// The History pages of the Reconstruction South: the lives of its barons, the
// great roads that came out of the wreck, and the episodes of the age that a
// railroad man of the South had a hand in. Dates are as the standard
// histories give them.

const S = 'south-1865';

const chain = (...ids: string[]): [string, string][] => ids.slice(1).map((id, i) => [ids[i]!, id]);

export const SOUTH_BIOGRAPHIES: Biography[] = [
  {
    id: 'mahone', scenario: S,
    born: '1 December 1826, Southampton County, Virginia', died: '8 October 1895, Washington',
    roads: ['Norfolk and Petersburg', 'South Side', 'Virginia and Tennessee', 'Atlantic, Mississippi and Ohio'],
    paragraphs: [
      'A tavern keeper\'s son who went to the Virginia Military Institute, Mahone laid out the Norfolk and Petersburg across the Dismal Swamp on a bed of logs and earth that is still in use. In the war he rose to major general, and his counter-attack at the Crater in 1864 made his name.',
      'After the surrender he became president of the Norfolk and Petersburg, the South Side and the Virginia and Tennessee, and in 1870 got the legislature to join them as the Atlantic, Mississippi and Ohio. Its initials, the papers said, stood for All Mine and Otelia\'s, after his wife. The panic of 1873 broke it, and in 1881 the bondholders sold it to Philadelphia men who called it the Norfolk and Western.',
      'By then Mahone led the Readjusters, a party of Black and white Virginians who scaled down the state debt and spent the savings on schools. He sat in the Senate from 1881 to 1887.',
    ],
    accomplishments: ['Built the Norfolk and Petersburg through the Dismal Swamp', 'Joined the roads from Norfolk to Bristol into one line in 1870', 'Led the Readjusters to power in Virginia in 1879'],
    scandals: ['The Atlantic, Mississippi and Ohio went to a receiver in 1876 under his management', 'His enemies called his machine a boss rule of patronage and coercion'],
  },
  {
    id: 'guthrie', scenario: S,
    born: '5 December 1792, Bardstown, Kentucky', died: '13 March 1869, Louisville',
    roads: ['Louisville and Nashville'],
    paragraphs: [
      'A Louisville lawyer, banker and land dealer, Guthrie was Secretary of the Treasury under Franklin Pierce. He became president of the Louisville and Nashville in 1860, the year after it opened.',
      'Kentucky stayed in the Union, and so did his road. It carried the Union armies south to Nashville and Chattanooga at government rates, and came out of the war with money in the bank while every road south of it lay in ruins. He went to the Senate in 1865 and resigned for his health in 1868.',
    ],
    accomplishments: ['Kept the Louisville and Nashville running for the Union through the war', 'Left the road the strongest in the South'],
    scandals: ['Accused by Confederate sympathizers of profiting from the Union\'s war trade'],
  },
  {
    id: 'kimball', scenario: S,
    born: '1832, Oxford County, Maine', died: '1895',
    roads: ['Brunswick and Albany', 'Cherokee Railroad'],
    paragraphs: [
      'A carriage maker who sold sleeping cars for George Pullman, Kimball came to Atlanta in 1867 and charmed it. He built the Kimball House hotel, an opera house that became the state capitol, and railroads on the credit of the State of Georgia.',
      'Governor Rufus Bullock\'s legislature endorsed his bonds at fifteen thousand dollars a mile. When Bullock fled the state in 1871, Kimball\'s companies failed and he left too. The Redeemers repudiated the endorsements. He came back to Atlanta in 1874 and was forgiven enough to run its Cotton Exposition in 1881.',
    ],
    accomplishments: ['Built the Kimball House, the grandest hotel in the South', 'Organized the International Cotton Exposition of 1881'],
    scandals: ['The Brunswick and Albany\'s endorsed bonds were repudiated by Georgia', 'The legislature\'s committee found the state had endorsed bonds on track that was never laid'],
  },
  {
    id: 'swepson', scenario: S,
    born: '1819, North Carolina', died: '1883, Haw River, North Carolina',
    roads: ['Western North Carolina', 'Florida Central', 'Jacksonville, Pensacola and Mobile'],
    paragraphs: [
      'A merchant and banker of the Haw River, Swepson was a Democrat who made friends of the Republican legislature of 1868. He became president of the Western Division of the Western North Carolina Railroad, and got the state to issue millions in special tax bonds for it.',
      'Most of the money never reached the road. With Milton Littlefield he paid the legislators, and with the rest he bought Florida railroads. North Carolina\'s Fraud Commission traced it in 1871, and the state later repudiated the bonds.',
    ],
    accomplishments: ['Raised more for the Western North Carolina than any man before him'],
    scandals: ['Diverted the Western North Carolina\'s bond money into Florida roads', 'Named by the state\'s Fraud Commission in 1871'],
  },
  {
    id: 'littlefield', scenario: S,
    born: '1830, Onondaga County, New York', died: '1899, New York',
    roads: ['Western North Carolina', 'Jacksonville, Pensacola and Mobile'],
    paragraphs: [
      'A lawyer from Illinois who knew Lincoln, Littlefield commanded Black troops in South Carolina and stayed in the South when the war ended. In Raleigh he kept a bar in his hotel rooms for the legislature and lobbied through the railroad bond bills of 1868 and 1869. The papers called him the Prince of Carpetbaggers.',
      'With Swepson\'s money he bought the Florida roads and joined them as the Jacksonville, Pensacola and Mobile, then sold its four million dollars of Florida state bonds in Europe. The road was never built to Mobile. He refused to go back to North Carolina to stand trial, and Florida would not send him.',
    ],
    accomplishments: ['Raised a Black regiment in the war and rose to brevet major general'],
    scandals: ['Bribed the North Carolina legislature of 1868 to vote the railroad bonds', 'Sold Florida\'s railroad bonds in Europe for a line he never built'],
  },
  {
    id: 'stanton', scenario: S,
    born: 'Massachusetts, dates not certain', died: 'Not known',
    roads: ['Alabama and Chattanooga'],
    paragraphs: [
      'John C. Stanton and his brother Daniel were Boston promoters who took up the Alabama and Chattanooga in 1868. Alabama\'s Republican legislature endorsed its bonds at sixteen thousand dollars a mile, and lent it two millions more in state bonds.',
      'The road opened from Chattanooga to Meridian in 1871 and defaulted on its interest within weeks. The governor seized it, and the state was left owing for it. Stanton was accused of having paid for every vote that endorsed it.',
    ],
    accomplishments: ['Ran the first through line from Chattanooga to Meridian'],
    scandals: ['The Alabama and Chattanooga\'s default left the state with millions of endorsed bonds', 'Accused of bribing the Alabama legislature'],
  },
  {
    id: 'sloss', scenario: S,
    born: '7 March 1820, Mooresville, Alabama', died: '4 May 1890, Birmingham',
    roads: ['Nashville and Decatur', 'South and North Alabama'],
    paragraphs: [
      'A north Alabama storekeeper and planter, Sloss became president of the Nashville and Decatur after the war. He saw that the South and North Alabama, half graded across the mineral country of Jones Valley, would make a city where it crossed the Alabama and Chattanooga.',
      'In 1871 he persuaded Albert Fink and the Louisville and Nashville to finish it, and Birmingham was laid out at the crossing. He built the City Furnaces there in 1881. The Sloss furnaces burned for ninety years.',
    ],
    accomplishments: ['Brought the Louisville and Nashville to Birmingham', 'Founded the Sloss Furnace Company'],
    scandals: ['His furnaces and mines worked leased convicts'],
  },
  {
    id: 'joe-brown', scenario: S,
    born: '15 April 1821, Pickens District, South Carolina', died: '30 November 1894, Atlanta',
    roads: ['Western and Atlantic', 'Dade Coal Company'],
    paragraphs: [
      'Georgia\'s governor through the war, Brown fought Jefferson Davis over conscription. After the surrender he joined the Republicans, became chief justice, and in 1870 led the company that leased the state\'s own Western and Atlantic for twenty years at twenty-five thousand dollars a month.',
      'He went back to the Democrats when the Redeemers came in, and sat in the Senate from 1880 to 1891. His Dade Coal Company was among the largest lessees of Georgia\'s convicts.',
    ],
    accomplishments: ['Leased the Western and Atlantic from the state in 1870', 'Four times governor of Georgia'],
    scandals: ['The Western and Atlantic lease went to his friends at a low rent', 'His coal mines worked leased convicts'],
  },
  {
    id: 'plant', scenario: S,
    born: '27 October 1819, Branford, Connecticut', died: '23 June 1899, New York',
    roads: ['Savannah, Florida and Western', 'Charleston and Savannah', 'South Florida', 'Plant System'],
    paragraphs: [
      'An express messenger who rose to run the Adams Express in the South, Plant bought out its Southern business at the start of the war and kept the Southern Express running across the Confederacy.',
      'In 1879 he bought the bankrupt Atlantic and Gulf at foreclosure, and then road after road across south Georgia and Florida. He reached Tampa in 1884, built its port and the Tampa Bay Hotel, and ran steamers to Key West and Havana. His Plant System was merged into the Atlantic Coast Line in 1902.',
    ],
    accomplishments: ['Built the Plant System of railroads and steamers across the Southeast', 'Made Tampa a port'],
    scandals: ['His Southern Express carried for the Confederacy while it was owned in the North'],
  },
  {
    id: 'milton-smith', scenario: S,
    born: '12 September 1836, Greene County, New York', died: '22 February 1921, Louisville',
    roads: ['Louisville and Nashville'],
    paragraphs: [
      'A telegrapher and railroad clerk who came south before the war and ran Union military lines in it, Smith joined the Louisville and Nashville in 1866 and was its president, with one short break, from 1882 until his death.',
      'He believed a railroad should own the country it served. He pushed the road into the coal and iron of north Alabama, fought every rate commission and every rival, and made the Louisville and Nashville the master of the South\'s middle.',
    ],
    accomplishments: ['Built the Louisville and Nashville into the mineral district of Alabama', 'President of the road for nearly forty years'],
    scandals: ['Told the Interstate Commerce Commission its rate rules were none of its business', 'Fought Alabama\'s railroad commission through the courts for twenty years'],
  },
  {
    id: 'flagler', scenario: S,
    born: '2 January 1830, Hopewell, New York', died: '20 May 1913, West Palm Beach, Florida',
    roads: ['Jacksonville, St. Augustine and Halifax River', 'Florida East Coast'],
    paragraphs: [
      'John D. Rockefeller\'s partner in Standard Oil, Flagler came to St. Augustine in 1883 and saw a winter resort for the rich. He built the Ponce de Leon hotel, bought the little railroads that brought guests to it, and carried them on down the coast.',
      'His Florida East Coast reached Palm Beach in 1894 and Miami in 1896, and in 1912 it crossed the sea to Key West on a chain of viaducts over the keys.',
    ],
    accomplishments: ['Built the Florida East Coast from Jacksonville to Key West', 'Founded Palm Beach and made Miami a city'],
    scandals: ['Florida changed its divorce law in 1901 so that he could divorce his insane wife'],
  },
  {
    id: 'inman', scenario: S,
    born: '23 October 1844, Dandridge, Tennessee', died: '5 November 1896, New Canaan, Connecticut',
    roads: ['Richmond and West Point Terminal', 'Richmond and Danville', 'East Tennessee, Virginia and Georgia', 'Central of Georgia'],
    paragraphs: [
      'A Confederate soldier who went to New York with nothing after the war and made a fortune in cotton, Inman helped found the New York Cotton Exchange and put Northern money to work in the South.',
      'With his friends he took over the Richmond and West Point Terminal, a holding company that bought the Richmond and Danville, the East Tennessee and the Central of Georgia. It was the largest railroad system in the South and it was badly run. It failed in 1892 and Morgan rebuilt it as the Southern Railway.',
    ],
    accomplishments: ['Gathered nine thousand miles of Southern road under the Richmond Terminal', 'A founder of the Tennessee Coal, Iron and Railroad Company'],
    scandals: ['The Richmond Terminal\'s collapse in 1892 ruined its shareholders', 'The Tennessee Coal, Iron and Railroad Company worked leased convicts in its mines'],
  },
];

export const SOUTH_FIGURES: Figure[] = [
  {
    id: 'fink', scenario: S, name: 'Albert Fink', role: 'Engineer and pool commissioner',
    born: '27 October 1827, Lauterbach, Hesse', died: '3 April 1897, Ossining, New York',
    roads: ['Baltimore and Ohio', 'Louisville and Nashville', 'Southern Railway and Steamship Association'],
    paragraphs: [
      'A German engineer who built bridges for the Baltimore and Ohio on a truss of his own design, Fink went to the Louisville and Nashville and built its great bridge over the Green River. He rebuilt the road through the war and ran it after Guthrie.',
      'He was the first to work out what it cost to carry a ton a mile. In 1875 he organized the Southern Railway and Steamship Association, a pool that set the rates on the cotton and divided the traffic, and in 1877 the Northern trunk lines made him their commissioner.',
    ],
    accomplishments: ['Invented the Fink truss', 'Organized the Southern Railway and Steamship Association in 1875'],
    scandals: ['Farmers and shippers called his pools a conspiracy to hold up rates'],
  },
  {
    id: 'wadley', scenario: S, name: 'William M. Wadley', role: 'President of the Central of Georgia',
    born: '1813, Brentwood, New Hampshire', died: '1882, Saratoga Springs, New York',
    roads: ['Central of Georgia', 'Confederate railroads'],
    paragraphs: [
      'A New Hampshire blacksmith who came south to build bridges, Wadley ran the Confederacy\'s railroads for a time and then the Central of Georgia, which Sherman had torn up from Atlanta to the sea.',
      'He had it running to Macon within a year of the surrender, leased the roads around it until the Central reached from Savannah to Montgomery, and built the Ocean Steamship Company to carry its cotton to New York.',
    ],
    accomplishments: ['Rebuilt the Central of Georgia after Sherman\'s march', 'Gathered the Central system of Georgia and Alabama roads'],
    scandals: ['The Georgia constitution of 1877 forbade the Central\'s leases, and the courts fought over them for years'],
  },
];

const LN_1859 = chain('louisville', 'elizabethtown', 'bowling-green', 'gallatin', 'nashville');
const LN_1872 = [...LN_1859, ...chain('nashville', 'columbia-tn', 'decatur', 'birmingham', 'montgomery'), ...chain('bowling-green', 'clarksville')];
const LN_1881 = [...LN_1872, ...chain('montgomery', 'mobile', 'new-orleans'), ...chain('montgomery', 'pensacola'), ...chain('louisville', 'frankfort', 'lexington-ky'), ...chain('nashville', 'murfreesboro', 'stevenson', 'chattanooga')];

const RD_1856 = chain('richmond-va', 'burkeville', 'danville');
const RD_1871 = [...RD_1856, ...chain('danville', 'greensboro', 'salisbury', 'charlotte'), ...chain('goldsboro', 'raleigh', 'durham', 'greensboro')];
const RD_1886 = [...RD_1871, ...chain('charlotte', 'columbia-sc', 'augusta'), ...chain('salisbury', 'morganton', 'asheville'), ...chain('columbia-sc', 'greenville-sc'), ...chain('bristol', 'greeneville', 'knoxville', 'cleveland-tn', 'chattanooga'), ...chain('cleveland-tn', 'dalton', 'rome-ga', 'atlanta', 'macon', 'jesup', 'brunswick'), ...chain('memphis', 'grand-junction', 'corinth', 'tuscumbia', 'decatur', 'huntsville', 'stevenson')];
const SOU_1894 = [...RD_1886, ...chain('charlotte', 'spartanburg', 'greenville-sc', 'gainesville-ga', 'atlanta'), ...chain('washington', 'alexandria-va', 'gordonsville', 'charlottesville', 'lynchburg', 'danville')];

const CG_1843 = chain('savannah', 'millen', 'macon');
const CG_1860 = [...CG_1843, ...chain('millen', 'augusta'), ...chain('macon', 'griffin', 'atlanta'), ...chain('macon', 'americus', 'albany-ga'), ...chain('macon', 'columbus-ga')];
const CG_1881 = [...CG_1860, ...chain('augusta', 'atlanta'), ...chain('atlanta', 'west-point', 'opelika', 'montgomery'), ...chain('opelika', 'columbus-ga')];

const NW_1858 = chain('norfolk', 'petersburg', 'burkeville', 'lynchburg', 'big-lick', 'wytheville', 'bristol');
const NW_1892 = [...NW_1858, ...chain('wytheville', 'huntington')];

const CO_1860 = chain('richmond-va', 'gordonsville', 'charlottesville', 'staunton');
const CO_1873 = [...CO_1860, ...chain('staunton', 'charleston-wv', 'huntington')];
const CO_1888 = [...CO_1873, ...chain('richmond-va', 'newport-news'), ...chain('huntington', 'ashland', 'cincinnati')];

const ACL_1860 = [...chain('richmond-va', 'petersburg', 'weldon', 'goldsboro', 'wilmington-nc'), ...chain('wilmington-nc', 'florence', 'columbia-sc'), ...chain('charleston', 'florence')];
const ACL_1902 = [...ACL_1860, ...chain('charleston', 'savannah', 'jesup', 'waycross', 'jacksonville'), ...chain('waycross', 'valdosta', 'thomasville'), ...chain('jacksonville', 'palatka', 'sanford', 'orlando', 'tampa')];

export const SOUTH_RAIL_HISTORIES: RailHistory[] = [
  {
    id: 'ln', scenario: S, name: 'Louisville and Nashville', began: '1850, chartered by Kentucky',
    people: ['James Guthrie', 'Albert Fink', 'Milton H. Smith', 'August Belmont'],
    paragraphs: [
      'The Louisville and Nashville opened in 1859, just in time for the war. Kentucky stayed in the Union and so did the road, carrying the armies south at government rates. In 1865 it was the one strong road in the South.',
      'It spent the next twenty years buying the roads below it, to Decatur and Montgomery in 1871, through the new mineral town of Birmingham in 1872, to Mobile, Pensacola and New Orleans by 1880. Under Milton Smith it owned the coal and iron country of Alabama and fought every rate commission in the South.',
    ],
    milestones: [['1859', 'Opens from Louisville to Nashville'], ['1871', 'Leases the Nashville and Decatur and buys toward Montgomery'], ['1872', 'Finishes the South and North Alabama through Birmingham'], ['1880', 'Reaches New Orleans and Pensacola, and buys the Nashville, Chattanooga and St. Louis stock'], ['1882', 'Milton Smith becomes president'], ['1902', 'Control bought by the Atlantic Coast Line']],
    eras: [
      { year: 1859, title: 'Louisville to Nashville', note: 'By Elizabethtown, Bowling Green and Gallatin.', links: LN_1859 },
      { year: 1872, title: 'Into Alabama', note: 'Through Decatur and the new town of Birmingham to Montgomery.', links: LN_1872 },
      { year: 1881, title: 'To the Gulf', note: 'Mobile, New Orleans and Pensacola, and the Nashville and Chattanooga in hand.', links: LN_1881 },
    ],
  },
  {
    id: 'southern', scenario: S, name: 'Southern Railway', began: '1847, as the Richmond and Danville, reorganized 1894',
    people: ['John H. Inman', 'Thomas A. Scott', 'J. Pierpont Morgan', 'Samuel Spencer'],
    paragraphs: [
      'The Richmond and Danville was a modest Virginia road until the Pennsylvania\'s Southern Railway Security Company took it in 1871 and leased the North Carolina Railroad to carry it to Charlotte. When the Security Company broke up, John Inman\'s Richmond and West Point Terminal made it the head of the largest system in the South, with the East Tennessee, the Central of Georgia and the roads to Atlanta.',
      'The Terminal was a holding company that milked its roads, and it failed in 1892. J. P. Morgan\'s firm reorganized it in 1894 as the Southern Railway, under Samuel Spencer.',
    ],
    milestones: [['1856', 'The Richmond and Danville opens'], ['1871', 'Leases the North Carolina Railroad'], ['1881', 'Richmond Terminal formed'], ['1886', 'The Terminal takes the East Tennessee, Virginia and Georgia'], ['1888', 'Takes the Central of Georgia'], ['1892', 'Into receivership'], ['1894', 'Reorganized by Morgan as the Southern Railway']],
    eras: [
      { year: 1856, title: 'Richmond to Danville', note: 'By Burkeville, across the South Side.', links: RD_1856 },
      { year: 1871, title: 'Into Carolina', note: 'The Piedmont link and the North Carolina Railroad under lease.', links: RD_1871 },
      { year: 1886, title: 'The Richmond Terminal', note: 'The East Tennessee, the Memphis and Charleston and the roads to Augusta and Asheville.', links: RD_1886 },
      { year: 1894, title: 'The Southern', note: 'Morgan\'s system, with the Air Line to Atlanta and the line to Washington.', links: SOU_1894 },
    ],
  },
  {
    id: 'central-ga', scenario: S, name: 'Central of Georgia', began: '1835, chartered with banking powers',
    people: ['William W. Gordon', 'William M. Wadley', 'Hugh M. Comer'],
    paragraphs: [
      'Savannah built the Central to bring the cotton of middle Georgia to its wharves instead of Charleston\'s. It was a bank as well as a railroad, and the richest company in the state when the war came.',
      'Sherman\'s march to the sea followed its track and destroyed it. William Wadley had it running again within a year, and gathered the roads to Atlanta, Columbus and Montgomery around it. The Richmond Terminal took it in 1888, and it went down with the Terminal.',
    ],
    milestones: [['1843', 'Opens from Savannah to Macon'], ['1864', 'Torn up by Sherman\'s march'], ['1866', 'Running again to Macon'], ['1881', 'Leases the Georgia Railroad with the Louisville and Nashville'], ['1888', 'Bought by the Richmond Terminal'], ['1895', 'Reorganized as the Central of Georgia Railway']],
    eras: [
      { year: 1843, title: 'Savannah to Macon', note: 'Two hundred miles up the Ogeechee and across the pine barrens.', links: CG_1843 },
      { year: 1860, title: 'The Central system', note: 'Augusta, Atlanta, Columbus and Albany, by its own roads and its allies\'.', links: CG_1860 },
      { year: 1881, title: 'Wadley\'s leases', note: 'The Georgia Railroad and the line through West Point to Montgomery.', links: CG_1881 },
    ],
  },
  {
    id: 'nw', scenario: S, name: 'Norfolk and Western', began: '1858, as the Norfolk and Petersburg',
    people: ['William Mahone', 'Frederick J. Kimball'],
    paragraphs: [
      'Three Virginia roads, the Norfolk and Petersburg, the South Side and the Virginia and Tennessee, ran end to end from Norfolk to Bristol by 1858. William Mahone joined them in 1870 as the Atlantic, Mississippi and Ohio.',
      'It failed in the depression of the seventies, and in 1881 Philadelphia men under Frederick Kimball bought it and called it the Norfolk and Western. They found the Pocahontas coal field in the mountains to the west, and the coal made the road one of the richest in the country.',
    ],
    milestones: [['1858', 'The three roads meet, Norfolk to Bristol'], ['1870', 'Joined as the Atlantic, Mississippi and Ohio'], ['1876', 'Into receivership'], ['1881', 'Bought by Philadelphia men as the Norfolk and Western'], ['1883', 'First coal from Pocahontas'], ['1892', 'Reaches the Ohio']],
    eras: [
      { year: 1858, title: 'Norfolk to Bristol', note: 'Three roads, one line.', links: NW_1858 },
      { year: 1892, title: 'The coal road', note: 'Over the mountains by the Pocahontas field to the Ohio.', links: NW_1892 },
    ],
  },
  {
    id: 'co', scenario: S, name: 'Chesapeake and Ohio', began: '1836, as the Louisa Railroad',
    people: ['Collis P. Huntington', 'Williams C. Wickham'],
    paragraphs: [
      'The Virginia Central ran from Richmond over the Blue Ridge to the Shenandoah before the war, and Virginia meant it to go on to the Ohio. The state could not pay for it, and in 1869 Collis Huntington took it up.',
      'He finished the line through the New River gorge to the Ohio in 1873 and laid out a town at its end, which he named Huntington. In 1882 he carried the road down the Peninsula to a port of his own at Newport News, and in 1888 to Cincinnati.',
    ],
    milestones: [['1850', 'The Virginia Central reaches the Blue Ridge'], ['1868', 'Becomes the Chesapeake and Ohio'], ['1869', 'Huntington takes it up'], ['1873', 'Reaches the Ohio at Huntington'], ['1882', 'Reaches Newport News'], ['1888', 'Reaches Cincinnati']],
    eras: [
      { year: 1860, title: 'The Virginia Central', note: 'Richmond over the Blue Ridge to Staunton.', links: CO_1860 },
      { year: 1873, title: 'To the Ohio', note: 'Through the New River gorge to Huntington.', links: CO_1873 },
      { year: 1888, title: 'Sea to Cincinnati', note: 'Newport News on the Chesapeake, Cincinnati on the Ohio.', links: CO_1888 },
    ],
  },
  {
    id: 'acl', scenario: S, name: 'Atlantic Coast Line', began: '1840, as the Wilmington and Weldon',
    people: ['William T. Walters', 'Henry B. Plant', 'Henry Walters'],
    paragraphs: [
      'The roads along the coast from Richmond to Charleston were bought up after the war by William Walters, a Baltimore liquor merchant and art collector, and his friends. They ran them together as the Atlantic Coast Line long before it was one company.',
      'In 1902 the Coast Line bought Henry Plant\'s system of Georgia and Florida roads, and the Louisville and Nashville with it.',
    ],
    milestones: [['1840', 'The Wilmington and Weldon opens'], ['1869', 'Walters and his friends buy into the coast roads'], ['1900', 'Incorporated as the Atlantic Coast Line Railroad'], ['1902', 'Buys the Plant System and control of the Louisville and Nashville']],
    eras: [
      { year: 1860, title: 'The coast roads', note: 'Richmond to Wilmington and on to Columbia and Charleston.', links: ACL_1860 },
      { year: 1902, title: 'With the Plant System', note: 'Savannah, Jacksonville and Tampa.', links: ACL_1902 },
    ],
  },
];

export const SOUTH_EPISODES: Episode[] = [
  {
    id: 'convict-leasing', scenario: S, title: 'Convict leasing', years: '1866 to 1928',
    paragraphs: [
      'After emancipation the Southern states wrote Black Codes and vagrancy laws that sent freedmen to prison for small offenses, or for none, for being out of work, for a debt, for walking on the road at night. The war had wrecked the penitentiaries and the states had no money to rebuild them. They leased the prisoners instead, to whoever would pay for them, and nine in ten of those leased were Black.',
      'The lessees were railroad contractors, coal and iron companies, turpentine camps and planters. Convict gangs graded the roads of the Reconstruction South and dug the coal of Alabama and Tennessee. Georgia leased its first convicts in 1868 to build a railroad. North Carolina sent hers to tunnel the Western North Carolina through the Blue Ridge, where many of them died. Joseph E. Brown\'s Dade Coal Company, the Tennessee Coal, Iron and Railroad Company and the Sloss furnaces all worked leased men.',
      'The lessee paid the state for each man and owned his labor, and he had no reason to keep him alive past the end of the lease. Death rates ran far above those of any prison in the North, and in some states and years more than one leased convict in ten died. Reformers called it worse than slavery, because no one owned the men.',
      'Free miners in Tennessee, whose wages the convicts undercut, freed the convicts from the stockades in the Coal Creek War of 1891 and 1892, and Tennessee ended its lease in 1896. Others held on. Florida stopped in 1923 after a young prisoner from North Dakota was flogged to death in a turpentine camp, and Alabama, the last, in 1928.',
    ],
    milestones: [['1866', 'Mississippi and Alabama lease their first freedmen convicts'], ['1868', 'Georgia leases convicts to build a railroad'], ['1879', 'Convict gangs finish the Swannanoa tunnel on the Western North Carolina'], ['1891', 'The Coal Creek War in Tennessee'], ['1896', 'Tennessee ends convict leasing'], ['1923', 'Florida ends it'], ['1928', 'Alabama, the last state, ends it']],
  },
  {
    id: 'endorsements', scenario: S, title: 'Endorsed bonds and repudiation', years: '1866 to 1884',
    paragraphs: [
      'The Reconstruction legislatures wanted the railroads rebuilt and new ones built to every county seat. They had no money, so they lent the states\' credit. A road that graded and laid so many miles could have its bonds endorsed by the state at so many thousand dollars a mile. Alabama endorsed at sixteen thousand, Georgia at fifteen, and North Carolina issued special tax bonds outright.',
      'The bonds sold in New York and London, because a state stood behind them. Much of the money was stolen, and much of the track was never laid. When the panic of 1873 came, the roads defaulted and the states were left with the debts.',
      'The Redeemer Democrats who took back the states from the Republicans called the debts fraudulent, and repudiated them, Georgia in 1872 and in its constitution of 1877, North Carolina in 1879, Arkansas in 1884. Alabama settled at a fraction. In Virginia William Mahone\'s Readjusters scaled the old debt down. A Southern state\'s bond was not worth much in Europe for fifty years.',
    ],
    milestones: [['1868', 'North Carolina\'s legislature votes millions in special tax bonds for railroads'], ['1870', 'Alabama endorses the Alabama and Chattanooga at sixteen thousand dollars a mile'], ['1871', 'The Alabama and Chattanooga defaults, and Georgia\'s governor Bullock flees'], ['1872', 'Georgia repudiates its endorsements'], ['1879', 'North Carolina repudiates the special tax bonds, and the Readjusters win Virginia'], ['1884', 'Arkansas repudiates its railroad bonds']],
  },
  {
    id: 'holding-companies', scenario: S, title: 'The holding companies', years: '1871 to 1894',
    paragraphs: [
      'A railroad\'s charter usually did not let it own the stock of another. The Pennsylvania\'s Tom Scott and his friends found the way around it in 1871, when they put the shares of Southern roads in a separate company, the Southern Railway Security Company. The South had no capital and its shares were cheap. Within two years the company had an interest in lines from Richmond to Atlanta and west to Memphis. The panic of 1873 cut off its money, and it sold nearly everything over the next few years.',
      'The Richmond and West Point Terminal Railway and Warehouse Company was chartered in Virginia in 1880 for the Richmond and Danville, whose own charter let it buy only the roads it touched. In 1886 the Terminal bought the Richmond and Danville itself, and soon after the East Tennessee, Virginia and Georgia and the Central of Georgia. John Inman of Tennessee, a cotton broker in New York, was its president from 1888.',
      'It was built on bonds secured by the stock of its own roads, and the roads could not earn the interest. A committee of investigation reported in 1892, receivers followed, and in 1894 J. P. Morgan put the wreck together again as the Southern Railway.',
    ],
    milestones: [['1871', 'The Southern Railway Security Company is formed'], ['1873', 'The panic ends its buying'], ['1880', 'The Richmond Terminal is chartered'], ['1886', 'It buys the Richmond and Danville'], ['1888', 'It buys the Central of Georgia, and John Inman is president'], ['1892', 'It goes to receivers'], ['1894', 'Morgan forms the Southern Railway']],
  },
  {
    id: 'fink-pool', scenario: S, title: 'Albert Fink\'s association', years: '1875 to 1887',
    paragraphs: [
      'After the war too many roads and steamship lines wanted the same cotton, and they cut rates until none of them earned its interest. Albert Fink, a German engineer who had built the bridges of the Louisville and Nashville and become its vice president, worked out what a ton cost to carry and showed that the rate wars were ruinous.',
      'In 1875 the Southern roads formed the Southern Railway and Steamship Association with Fink as its commissioner. It published one tariff, and gave each road a share of the business to each competitive town. A road that carried more than its share paid part of the money over to the others. Members put down deposits against cheating, and cheated all the same, with rebates, false weights and false classes of freight.',
      'Fink went to New York in 1877 to do the same for the trunk lines. The Southern association was reckoned the best run pool in the country, and lasted until the Interstate Commerce Act forbade pooling in 1887.',
    ],
    milestones: [['1875', 'The association is formed at Atlanta'], ['1877', 'Fink leaves for the trunk lines\' pool in New York'], ['1887', 'The Interstate Commerce Act forbids pooling']],
  },
  {
    id: 'gauge-day', scenario: S, title: 'The change of gauge', years: '1861 to 1886',
    paragraphs: [
      'The first Southern roads were laid five feet wide, and the rest followed them. North of the Potomac and the Ohio the rails were four feet eight and a half inches apart. Before the war it hardly mattered, because the lines did not meet. After it every bale and every passenger bound north had to change cars, or be hoisted in the car onto other wheels.',
      'The Illinois Central moved a rail on its line from the Ohio to New Orleans in one day in 1881, and the Mobile and Ohio did the same in July 1885. The others were losing the through trade and could wait no longer. In February 1886 their managers met at Atlanta and chose the 31st of May and the 1st of June.',
      'For weeks gangs drew every other spike and set new ones three inches in. At half past three on the first morning they began to move the west rail. By the next afternoon more than thirteen thousand miles had been changed, and thousands of cars and engines with them. The chosen gauge was four feet nine, to match the Pennsylvania, half an inch from standard.',
    ],
    milestones: [['1881', 'The Illinois Central changes its line to New Orleans'], ['1885', 'The Mobile and Ohio changes in July'], ['1886', 'The managers meet at Atlanta in February, and the South changes on May 31 and June 1']],
  },
  {
    id: 'new-south', scenario: S, title: 'The New South', years: '1867 to 1894',
    paragraphs: [
      'Henry Grady of the Atlanta Constitution told a New York dinner in 1886 that the Old South of slavery and secession was dead, and that there was a New South of union and freedom. He meant furnaces and mills, and he wanted Northern money for them.',
      'Some of it came. Birmingham was laid out in 1871 where two railroads crossed between the ore of Red Mountain and the coal of the Warrior field, and by 1890 it made more pig iron than most Northern towns. Charleston sold its river phosphate to the cotton planters. The Dukes at Durham put in cigarette machines in 1884 and made a trust. Mills went up along the streams of the Carolina Piedmont, with whole families at the frames and children among them.',
      'The boosters did not speak of what most people had. Cotton fell to seven cents, and a sharecropper owed the store for his seed before he planted it. Black Southerners were kept out of most of the mills, and lost the vote and much else in these same years.',
    ],
    milestones: [['1867', 'Phosphate is mined at Charleston'], ['1871', 'Birmingham is founded'], ['1881', 'The International Cotton Exposition opens at Atlanta'], ['1886', 'Grady speaks in New York'], ['1888', 'The Ponce de Leon opens at St. Augustine'], ['1894', 'Cotton falls to seven cents']],
  },
  {
    id: 'morganization', scenario: S, title: 'Morgan and the Southern Railway', years: '1892 to 1894',
    paragraphs: [
      'When the Richmond Terminal failed its creditors formed committees, and the committees fought. In the spring of 1893 they went to Drexel, Morgan and Company, and Morgan would act only if all of them deposited their securities with him first. Then the panic broke, and there was no one else to ask.',
      'His plan became the pattern for railroads all over the country. The fixed charges were cut to what the road could earn in its worst years. The bondholders took new bonds at a lower rate, and preferred stock for the rest. The stockholders were assessed in cash for the privilege of staying stockholders. Then the whole of the stock went into a voting trust, so that the management he chose could not be voted out.',
      'The Southern Railway was chartered by Virginia in 1894 and took over more than thirty companies and about 4,400 miles. Samuel Spencer, who had been a clerk on the Richmond and Danville, was its president. The papers called the method Morganization, and by 1900 a sixth of the country\'s mileage had been through it.',
    ],
    milestones: [['1892', 'The Richmond Terminal\'s roads go to receivers'], ['1893', 'Drexel, Morgan and Company publish their plan in May'], ['1894', 'The Southern Railway is organized']],
  },
];
