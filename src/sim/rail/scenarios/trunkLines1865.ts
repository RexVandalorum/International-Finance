import type { Baron, City, Railroad, RailScenario } from '../types';

// The trunk line wars: New York to Chicago, 1865 to 1880.
// Mileages are close to the period figures. Populations are rounded from the
// 1860 census. Capital is approximate and meant to give each company the right
// size relative to the others, not to match any one annual report.

const M = 1_000_000;

const cities: City[] = [
  { id: 'new-york', name: 'New York', state: 'New York', lat: 40.71, lon: -74.01, population: 1_080_000, port: 'sea', note: 'With Brooklyn and Jersey City. The prize every trunk line fights to reach.' },
  { id: 'albany', name: 'Albany', state: 'New York', lat: 42.65, lon: -73.75, population: 62_000, port: 'river', note: 'Where the Hudson meets the Central. Whoever holds the bridge here holds the through traffic.' },
  { id: 'syracuse', name: 'Syracuse', state: 'New York', lat: 43.05, lon: -76.15, population: 28_000, note: 'Salt works and the Erie Canal.' },
  { id: 'rochester', name: 'Rochester', state: 'New York', lat: 43.16, lon: -77.61, population: 48_000, note: 'Flour mills on the Genesee.' },
  { id: 'buffalo', name: 'Buffalo', state: 'New York', lat: 42.89, lon: -78.88, population: 81_000, port: 'lake', note: 'The lake port where western grain meets the eastern railroads and the canal.' },
  { id: 'binghamton', name: 'Binghamton', state: 'New York', lat: 42.1, lon: -75.91, population: 8_000 },
  { id: 'elmira', name: 'Elmira', state: 'New York', lat: 42.09, lon: -76.81, population: 9_000, note: 'Coal from Pennsylvania comes north here.' },
  { id: 'hornellsville', name: 'Hornellsville', state: 'New York', lat: 42.33, lon: -77.66, population: 3_000, note: 'An Erie junction town, where the line splits for Buffalo and Dunkirk.' },
  { id: 'dunkirk', name: 'Dunkirk', state: 'New York', lat: 42.48, lon: -79.33, population: 5_000, port: 'lake', note: 'The Erie\'s original lake terminus.' },
  { id: 'erie', name: 'Erie', state: 'Pennsylvania', lat: 42.13, lon: -80.09, population: 9_000, port: 'lake', note: 'Famous for the gauge war of 1853, when townspeople tore up track to keep the break of gauge in town.' },
  { id: 'cleveland', name: 'Cleveland', state: 'Ohio', lat: 41.5, lon: -81.69, population: 43_000, port: 'lake', note: 'Oil refining is just starting here.' },
  { id: 'toledo', name: 'Toledo', state: 'Ohio', lat: 41.65, lon: -83.54, population: 14_000, port: 'lake' },
  { id: 'detroit', name: 'Detroit', state: 'Michigan', lat: 42.33, lon: -83.05, population: 46_000, port: 'lake', note: 'A ferry crosses to Windsor and the Great Western of Canada.' },
  { id: 'chicago', name: 'Chicago', state: 'Illinois', lat: 41.88, lon: -87.63, population: 112_000, port: 'lake', note: 'The fastest-growing city in the country, and the gateway to western grain and cattle.' },
  { id: 'fort-wayne', name: 'Fort Wayne', state: 'Indiana', lat: 41.08, lon: -85.14, population: 10_000 },
  { id: 'philadelphia', name: 'Philadelphia', state: 'Pennsylvania', lat: 39.95, lon: -75.17, population: 565_000, port: 'sea', note: 'Home of the Pennsylvania Railroad and the largest manufacturing city in the country.' },
  { id: 'harrisburg', name: 'Harrisburg', state: 'Pennsylvania', lat: 40.27, lon: -76.88, population: 13_000 },
  { id: 'pittsburgh', name: 'Pittsburgh', state: 'Pennsylvania', lat: 40.44, lon: -80.0, population: 78_000, port: 'river', note: 'With Allegheny. Iron, glass and coal, at the head of the Ohio.' },
  { id: 'baltimore', name: 'Baltimore', state: 'Maryland', lat: 39.29, lon: -76.61, population: 212_000, port: 'sea', note: 'Home of the Baltimore and Ohio, the oldest railroad in the country.' },
  { id: 'wheeling', name: 'Wheeling', state: 'West Virginia', lat: 40.06, lon: -80.72, population: 14_000, port: 'river' },
  { id: 'columbus', name: 'Columbus', state: 'Ohio', lat: 39.96, lon: -83.0, population: 18_500 },
  { id: 'cincinnati', name: 'Cincinnati', state: 'Ohio', lat: 39.1, lon: -84.51, population: 161_000, port: 'river', note: 'Porkopolis, the meat-packing capital of the West.' },
  { id: 'indianapolis', name: 'Indianapolis', state: 'Indiana', lat: 39.77, lon: -86.16, population: 18_600 },
  { id: 'st-louis', name: 'St. Louis', state: 'Missouri', lat: 38.63, lon: -90.2, population: 161_000, port: 'river', note: 'The river city that hopes to beat Chicago to the western trade. No bridge crosses the Mississippi yet.' },
];

const barons: Baron[] = [
  { id: 'vanderbilt', name: 'Cornelius Vanderbilt', born: 1794, color: '#1d3f6e', blurb: 'The Commodore. Made his fortune in steamboats and is now buying railroads. Holds the Hudson River and the Harlem, and wants the Central.' },
  { id: 'richmond', name: 'Dean Richmond', born: 1804, color: '#5a7fa6', blurb: 'President of the New York Central and the leader of its Buffalo and Albany directors. In poor health.' },
  { id: 'drew', name: 'Daniel Drew', born: 1797, color: '#7a1f1f', blurb: 'A former cattle drover who treats the Erie as his private trading account. The most feared bear on Wall Street.' },
  { id: 'thomson', name: 'J. Edgar Thomson', born: 1808, color: '#2f5d2a', blurb: 'President of the Pennsylvania Railroad, an engineer who builds a well-run line. His vice president Tom Scott does the politics.' },
  { id: 'garrett', name: 'John W. Garrett', born: 1820, color: '#9a6412', blurb: 'President of the Baltimore and Ohio. Kept it running for the Union through the war and means to push it west.' },
  { id: 'lockwood', name: 'LeGrand Lockwood', born: 1820, color: '#5b3a6e', blurb: 'A Wall Street banker with the controlling interest in the Michigan Southern. Lives large and borrows heavily.' },
  { id: 'forbes', name: 'John Murray Forbes', born: 1813, color: '#2b6e6a', blurb: 'A Boston merchant who backs the Michigan Central with careful New England money.' },
  { id: 'gould', name: 'Jay Gould', born: 1836, arrives: 1867, color: '#3a3a3a', blurb: 'A young speculator who will join the Erie board. Quiet, patient and ruthless.' },
  { id: 'fisk', name: 'James Fisk', born: 1834, arrives: 1867, color: '#3a3a3a', blurb: 'Jubilee Jim, a showman and stock operator who will join Gould on the Erie.' },
];

const railroads: Railroad[] = [
  {
    id: 'hudson-river', name: 'Hudson River Railroad', short: 'Hudson River', gauge: 'standard', chartered: 1846,
    control: 'Cornelius Vanderbilt, president since 1864', baron: 'vanderbilt', stock: 7.0 * M, bonds: 6.4 * M,
    segments: [{ from: 'new-york', to: 'albany', miles: 144, double: true }],
    blurb: 'Runs up the east bank of the Hudson. Its only rival for winter traffic is the Harlem, since the river freezes.',
  },
  {
    id: 'harlem', name: 'New York and Harlem Railroad', short: 'Harlem', gauge: 'standard', chartered: 1831,
    control: 'Cornelius Vanderbilt, after cornering its stock in 1863 and 1864', baron: 'vanderbilt', stock: 6.0 * M, bonds: 5.5 * M,
    segments: [{ from: 'new-york', to: 'albany', miles: 153 }],
    blurb: 'Runs inland from New York to meet the Albany roads. Owns the only rail entrance to Manhattan below the Harlem River.',
  },
  {
    id: 'ny-central', name: 'New York Central Railroad', short: 'NY Central', gauge: 'standard', chartered: 1853,
    control: 'Dean Richmond and the Buffalo and Albany directors', baron: 'richmond', stock: 24.6 * M, bonds: 14.5 * M,
    segments: [
      { from: 'albany', to: 'syracuse', miles: 148, double: true },
      { from: 'syracuse', to: 'rochester', miles: 81, double: true },
      { from: 'rochester', to: 'buffalo', miles: 69, double: true },
    ],
    blurb: 'Ten small roads joined in 1853 into the water-level route across New York. Hands its eastbound freight to Hudson steamboats in summer and to Vanderbilt\'s lines in winter.',
  },
  {
    id: 'erie', name: 'Erie Railway', short: 'Erie', gauge: 'broad', chartered: 1832,
    control: 'A board led by Robert Berdell, with Daniel Drew as treasurer and chief speculator', baron: 'drew', stock: 24.9 * M, bonds: 19.8 * M,
    segments: [
      { from: 'new-york', to: 'binghamton', miles: 215 },
      { from: 'binghamton', to: 'elmira', miles: 57 },
      { from: 'elmira', to: 'hornellsville', miles: 59 },
      { from: 'hornellsville', to: 'buffalo', miles: 91 },
      { from: 'hornellsville', to: 'dunkirk', miles: 128 },
    ],
    blurb: 'Built to a six-foot gauge so no other road could use its cars. Steep, poorly kept and heavily watered, but the shortest line from New York to the lakes.',
  },
  {
    id: 'buffalo-state-line', name: 'Buffalo and State Line Railroad', short: 'Buffalo & State Line', gauge: 'standard', chartered: 1849,
    control: 'A board friendly to the New York Central', stock: 4.0 * M, bonds: 1.8 * M,
    segments: [
      { from: 'buffalo', to: 'dunkirk', miles: 40 },
      { from: 'dunkirk', to: 'erie', miles: 48 },
    ],
    blurb: 'With the Erie and North East, the first link along the south shore of Lake Erie, joining Buffalo to the Ohio lines.',
  },
  {
    id: 'cpa', name: 'Cleveland, Painesville and Ashtabula Railroad', short: 'Cleveland & Erie', gauge: 'standard', chartered: 1848,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 1.5 * M,
    segments: [{ from: 'erie', to: 'cleveland', miles: 95 }],
    blurb: 'A short, rich lake shore road that pays large dividends on the through traffic it carries.',
  },
  {
    id: 'cleveland-toledo', name: 'Cleveland and Toledo Railroad', short: 'Cleveland & Toledo', gauge: 'standard', chartered: 1853,
    control: 'Cleveland and New York shareholders', stock: 5.0 * M, bonds: 2.5 * M,
    segments: [{ from: 'cleveland', to: 'toledo', miles: 113 }],
    blurb: 'Carries the lake shore route on from Cleveland to Toledo.',
  },
  {
    id: 'michigan-southern', name: 'Michigan Southern and Northern Indiana Railroad', short: 'Michigan Southern', gauge: 'standard', chartered: 1855,
    control: 'LeGrand Lockwood holds the controlling interest', baron: 'lockwood', stock: 9.0 * M, bonds: 9.5 * M,
    segments: [
      { from: 'toledo', to: 'chicago', miles: 243 },
      { from: 'toledo', to: 'detroit', miles: 62 },
    ],
    blurb: 'The last link of the lake shore route into Chicago. Leases the Detroit, Monroe and Toledo.',
  },
  {
    id: 'michigan-central', name: 'Michigan Central Railroad', short: 'Michigan Central', gauge: 'standard', chartered: 1846,
    control: 'Boston investors led by John Murray Forbes', baron: 'forbes', stock: 8.5 * M, bonds: 6.0 * M,
    segments: [{ from: 'detroit', to: 'chicago', miles: 284 }],
    blurb: 'Bought from the state of Michigan in 1846 and run on conservative Boston lines. Meets the Great Western of Canada at Detroit.',
  },
  {
    id: 'great-western-canada', name: 'Great Western Railway of Canada', short: 'Great Western', gauge: 'provincial', chartered: 1845,
    control: 'British shareholders, through a board in London', stock: 20.0 * M, bonds: 8.0 * M,
    segments: [{ from: 'buffalo', to: 'detroit', miles: 229, via: [[-79.06, 43.11], [-79.87, 43.25], [-80.6, 43.15], [-81.25, 42.98], [-82.18, 42.4], [-83.0, 42.31]] }],
    blurb: 'A short cut across Canada West from the Niagara bridge to Windsor, on the five-and-a-half-foot Canadian gauge.',
  },
  {
    id: 'pennsylvania', name: 'Pennsylvania Railroad', short: 'Pennsylvania', gauge: 'standard', chartered: 1846,
    control: 'J. Edgar Thomson, president, with Tom Scott as vice president', baron: 'thomson', stock: 20.5 * M, bonds: 13.0 * M,
    segments: [
      { from: 'philadelphia', to: 'harrisburg', miles: 105, double: true },
      { from: 'harrisburg', to: 'pittsburgh', miles: 249, double: true },
    ],
    blurb: 'Crosses the Alleghenies by the Horseshoe Curve. The best-engineered and best-managed road in the country.',
  },
  {
    id: 'fort-wayne', name: 'Pittsburgh, Fort Wayne and Chicago Railway', short: 'Fort Wayne', gauge: 'standard', chartered: 1856,
    control: 'George W. Cass and a board of New York and Pittsburgh men', stock: 11.5 * M, bonds: 15.0 * M,
    segments: [
      { from: 'pittsburgh', to: 'fort-wayne', miles: 320 },
      { from: 'fort-wayne', to: 'chicago', miles: 148 },
    ],
    blurb: 'Carries the Pennsylvania\'s traffic on to Chicago. Reorganised after its 1859 bankruptcy and heavily bonded.',
  },
  {
    id: 'baltimore-ohio', name: 'Baltimore and Ohio Railroad', short: 'B&O', gauge: 'standard', chartered: 1827,
    control: 'John W. Garrett, president, with the city of Baltimore and the state of Maryland as large shareholders', baron: 'garrett', stock: 14.0 * M, bonds: 10.0 * M,
    segments: [{ from: 'baltimore', to: 'wheeling', miles: 379 }],
    blurb: 'The first common carrier railroad in America. Fought over all through the war and now rebuilding its bridges.',
  },
  {
    id: 'central-ohio', name: 'Central Ohio Railroad', short: 'Central Ohio', gauge: 'standard', chartered: 1847,
    control: 'An Ohio board, much in debt and courted by the B&O', stock: 2.6 * M, bonds: 2.9 * M,
    segments: [{ from: 'wheeling', to: 'columbus', miles: 137 }],
    blurb: 'Carries the B&O\'s traffic from the Ohio River to Columbus. Too weak to stand alone for long.',
  },
  {
    id: 'northern-central', name: 'Northern Central Railway', short: 'Northern Central', gauge: 'standard', chartered: 1854,
    control: 'Pennsylvania Railroad interests, with Simon Cameron on the board', baron: 'thomson', stock: 5.0 * M, bonds: 5.5 * M,
    segments: [
      { from: 'baltimore', to: 'harrisburg', miles: 85 },
      { from: 'harrisburg', to: 'elmira', miles: 180 },
    ],
    blurb: 'Brings Pennsylvania coal north to Elmira and gives the Pennsylvania a back door into Baltimore.',
  },
  {
    id: 'camden-amboy', name: 'Camden and Amboy Railroad', short: 'Camden & Amboy', gauge: 'standard', chartered: 1830,
    control: 'The Stevens family, under a monopoly granted by New Jersey', stock: 9.0 * M, bonds: 10.0 * M,
    segments: [{ from: 'philadelphia', to: 'new-york', miles: 90, double: true }],
    blurb: 'Holds a legal monopoly of rail traffic across New Jersey between New York and Philadelphia, and charges for it.',
  },
  {
    id: 'pwb', name: 'Philadelphia, Wilmington and Baltimore Railroad', short: 'Phila. & Baltimore', gauge: 'standard', chartered: 1836,
    control: 'Boston and Philadelphia shareholders', stock: 7.5 * M, bonds: 2.0 * M,
    segments: [{ from: 'philadelphia', to: 'baltimore', miles: 98, double: true }],
    blurb: 'The link between the North and Washington, busy and profitable after carrying the armies through the war.',
  },
  {
    id: 'cleveland-pittsburgh', name: 'Cleveland and Pittsburgh Railroad', short: 'Cleveland & Pitts.', gauge: 'standard', chartered: 1836,
    control: 'Cleveland and Pittsburgh directors', stock: 5.5 * M, bonds: 4.0 * M,
    segments: [{ from: 'cleveland', to: 'pittsburgh', miles: 150 }],
    blurb: 'Brings lake ore and grain to Pittsburgh, and coal back to the lake.',
  },
  {
    id: 'ccc', name: 'Cleveland, Columbus and Cincinnati Railroad', short: 'Cleveland & Columbus', gauge: 'standard', chartered: 1845,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 0.8 * M,
    segments: [{ from: 'cleveland', to: 'columbus', miles: 138 }],
    blurb: 'A cheaply built, lightly bonded road that pays a steady dividend.',
  },
  {
    id: 'little-miami', name: 'Little Miami Railroad', short: 'Little Miami', gauge: 'standard', chartered: 1836,
    control: 'Cincinnati directors', stock: 3.6 * M, bonds: 1.4 * M,
    segments: [{ from: 'columbus', to: 'cincinnati', miles: 120 }],
    blurb: 'Joins Cincinnati to Columbus with the Columbus and Xenia.',
  },
  {
    id: 'columbus-indianapolis', name: 'Columbus and Indianapolis Central Railway', short: 'Columbus & Indianapolis', gauge: 'standard', chartered: 1864,
    control: 'A local board', stock: 4.5 * M, bonds: 5.0 * M,
    segments: [{ from: 'columbus', to: 'indianapolis', miles: 188 }],
    blurb: 'A new combination of Ohio and Indiana lines heading west from Columbus.',
  },
  {
    id: 'indianapolis-cincinnati', name: 'Indianapolis and Cincinnati Railroad', short: 'Indianapolis & Cincinnati', gauge: 'standard', chartered: 1853,
    control: 'A local board', stock: 1.9 * M, bonds: 2.0 * M,
    segments: [{ from: 'cincinnati', to: 'indianapolis', miles: 110 }],
    blurb: 'Joins Cincinnati to the Indiana capital.',
  },
  {
    id: 'terre-haute-alton', name: 'Terre Haute, Alton and St. Louis Railroad', short: 'Terre Haute & St. Louis', gauge: 'standard', chartered: 1854,
    control: 'A board of eastern bondholders', stock: 4.0 * M, bonds: 6.0 * M,
    segments: [{ from: 'indianapolis', to: 'st-louis', miles: 262 }],
    blurb: 'With the Terre Haute and Richmond, the through route from Indianapolis to the Mississippi.',
  },
  {
    id: 'ohio-mississippi', name: 'Ohio and Mississippi Railroad', short: 'Ohio & Mississippi', gauge: 'broad', chartered: 1848,
    control: 'Bondholders in New York and London, after years in receivership', stock: 20.0 * M, bonds: 12.0 * M,
    segments: [{ from: 'cincinnati', to: 'st-louis', miles: 340 }],
    blurb: 'Built on the six-foot gauge to match the Erie. A direct line to St. Louis that has never paid its way.',
  },
  {
    id: 'chicago-alton', name: 'Chicago and Alton Railroad', short: 'Chicago & Alton', gauge: 'standard', chartered: 1847,
    control: 'Timothy Blackstone and a Chicago board', stock: 6.0 * M, bonds: 6.0 * M,
    segments: [{ from: 'chicago', to: 'st-louis', miles: 280 }],
    blurb: 'The straight line across the Illinois prairie between Chicago and St. Louis.',
  },
];

export const trunkLines1865: RailScenario = {
  id: 'trunk-lines-1865',
  name: 'The Trunk Line Wars',
  region: 'New York to Chicago',
  startYear: 1865,
  endYear: 1880,
  startingCash: 1_000_000,
  cities,
  railroads,
  barons,
  sourceNote: 'Routes and mileages follow the lines as they stood in 1865. Capital figures are approximate, chosen to show each company\'s size against the others.',
};
