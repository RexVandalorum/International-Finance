import type { Baron, City, Railroad, RailScenario } from '../types';

// The trunk line wars: New York to Chicago, 1865 to 1880.
// Mileages are close to the period figures. Populations are rounded from the
// 1860 census. Capital is approximate and meant to give each company the right
// size relative to the others, not to match any one annual report.

const M = 1_000_000;

const cities: City[] = [
  { id: 'new-york', name: 'New York', state: 'New York', lat: 40.71, lon: -74.01, population: 1_080_000, port: 'sea', note: 'With Brooklyn and Jersey City. The prize every trunk line fights to reach.', ships: { merchandise: 900, passengers: 2600 }, draws: { grain: 6, livestock: 5, coal: 3 }, water: 'river' },
  { id: 'albany', name: 'Albany', state: 'New York', lat: 42.65, lon: -73.75, population: 62_000, port: 'river', note: 'Where the Hudson meets the Central, and the gateway to Boston and New England. Whoever holds the bridge here holds the through traffic.', ships: { merchandise: 60, passengers: 250 }, draws: { grain: 4, livestock: 3, merchandise: 1.5 }, water: 'canal' },
  { id: 'syracuse', industry: 'salt', name: 'Syracuse', state: 'New York', lat: 43.05, lon: -76.15, population: 28_000, note: 'Salt works and the Erie Canal.', ships: { merchandise: 40, passengers: 120 }, water: 'canal' },
  { id: 'rochester', name: 'Rochester', state: 'New York', lat: 43.16, lon: -77.61, population: 48_000, note: 'Flour mills on the Genesee.', ships: { merchandise: 70, passengers: 180 }, draws: { grain: 1.0 }, water: 'canal' },
  { id: 'buffalo', name: 'Buffalo', state: 'New York', lat: 42.89, lon: -78.88, population: 81_000, port: 'lake', note: 'The lake port where western grain meets the eastern railroads and the canal.', ships: { merchandise: 80, passengers: 300 }, draws: { grain: 0.6, coal: 0.8 }, water: 'lakes' },
  { id: 'binghamton', industry: 'coal', hilly: true, name: 'Binghamton', state: 'New York', lat: 42.1, lon: -75.91, population: 8_000, note: 'Anthracite from the Scranton mines reaches the Erie here.', ships: { coal: 700, passengers: 50 } },
  { id: 'elmira', industry: 'coal', hilly: true, name: 'Elmira', state: 'New York', lat: 42.09, lon: -76.81, population: 9_000, note: 'Coal from Pennsylvania comes north here.', ships: { coal: 500, passengers: 50 } },
  { id: 'hornellsville', hilly: true, name: 'Hornellsville', state: 'New York', lat: 42.33, lon: -77.66, population: 3_000, note: 'An Erie junction town, where the line splits for Buffalo and Dunkirk.', ships: { passengers: 20 } },
  { id: 'dunkirk', name: 'Dunkirk', state: 'New York', lat: 42.48, lon: -79.33, population: 5_000, port: 'lake', note: 'The Erie\'s original lake terminus.', ships: { passengers: 25 }, water: 'lakes' },
  { id: 'erie', name: 'Erie', state: 'Pennsylvania', lat: 42.13, lon: -80.09, population: 9_000, port: 'lake', note: 'Famous for the gauge war of 1853, when townspeople tore up track to keep the break of gauge in town.', ships: { merchandise: 30, passengers: 60 }, draws: { coal: 0.4 }, water: 'lakes' },
  { id: 'cleveland', name: 'Cleveland', state: 'Ohio', lat: 41.5, lon: -81.69, population: 43_000, port: 'lake', note: 'Oil refining is just starting here.', ships: { merchandise: 90, grain: 80, passengers: 200 }, draws: { coal: 0.8 }, water: 'lakes' },
  { id: 'toledo', name: 'Toledo', state: 'Ohio', lat: 41.65, lon: -83.54, population: 14_000, port: 'lake', ships: { grain: 420, passengers: 70 }, west: true, water: 'lakes' },
  { id: 'detroit', name: 'Detroit', state: 'Michigan', lat: 42.33, lon: -83.05, population: 46_000, port: 'lake', note: 'A ferry crosses to Windsor and the Great Western of Canada.', ships: { grain: 160, merchandise: 40, passengers: 180 }, west: true, water: 'lakes' },
  { id: 'chicago', industry: 'stockyards', name: 'Chicago', state: 'Illinois', lat: 41.88, lon: -87.63, population: 112_000, port: 'lake', note: 'The fastest-growing city in the country, and the gateway to western grain and cattle.', ships: { grain: 1400, livestock: 330, merchandise: 90, passengers: 450 }, draws: { coal: 0.6, merchandise: 2 }, west: true, water: 'lakes' },
  { id: 'fort-wayne', name: 'Fort Wayne', state: 'Indiana', lat: 41.08, lon: -85.14, population: 10_000, ships: { grain: 110, livestock: 30, passengers: 50 }, west: true },
  { id: 'philadelphia', name: 'Philadelphia', state: 'Pennsylvania', lat: 39.95, lon: -75.17, population: 565_000, port: 'sea', note: 'Home of the Pennsylvania Railroad and the largest manufacturing city in the country.', ships: { merchandise: 650, passengers: 1500 }, draws: { grain: 2, livestock: 2.5, coal: 2 } },
  { id: 'harrisburg', industry: 'coal', hilly: true, name: 'Harrisburg', state: 'Pennsylvania', lat: 40.27, lon: -76.88, population: 13_000, ships: { coal: 700, merchandise: 30, passengers: 70 } },
  { id: 'pittsburgh', industry: 'iron', hilly: true, name: 'Pittsburgh', state: 'Pennsylvania', lat: 40.44, lon: -80.0, population: 78_000, port: 'river', note: 'With Allegheny. Iron, glass and coal, at the head of the Ohio.', ships: { coal: 900, merchandise: 300, passengers: 300 }, draws: { livestock: 0.4 }, water: 'ohio' },
  { id: 'baltimore', name: 'Baltimore', state: 'Maryland', lat: 39.29, lon: -76.61, population: 212_000, port: 'sea', note: 'Home of the Baltimore and Ohio, the oldest railroad in the country.', ships: { merchandise: 260, passengers: 600 }, draws: { grain: 2, livestock: 1.2, coal: 1.5 } },
  { id: 'cumberland', industry: 'coal', hilly: true, name: 'Cumberland', state: 'Maryland', lat: 39.65, lon: -78.76, population: 7_300, note: 'Coal from the Cumberland field goes east from here to Baltimore by the B&O.', ships: { coal: 900, passengers: 30 } },
  { id: 'wheeling', industry: 'coal', hilly: true, name: 'Wheeling', state: 'West Virginia', lat: 40.06, lon: -80.72, population: 14_000, port: 'river', ships: { coal: 350, passengers: 60 }, water: 'ohio' },
  { id: 'columbus', name: 'Columbus', state: 'Ohio', lat: 39.96, lon: -83.0, population: 18_500, ships: { grain: 120, livestock: 20, passengers: 100 }, west: true },
  { id: 'cincinnati', industry: 'stockyards', name: 'Cincinnati', state: 'Ohio', lat: 39.1, lon: -84.51, population: 161_000, port: 'river', note: 'Porkopolis, the meat-packing capital of the West.', ships: { grain: 160, livestock: 140, merchandise: 160, passengers: 500 }, west: true, water: 'ohio' },
  { id: 'indianapolis', name: 'Indianapolis', state: 'Indiana', lat: 39.77, lon: -86.16, population: 18_600, ships: { grain: 170, livestock: 60, passengers: 90 }, west: true },
  { id: 'st-louis', farBank: 'Mississippi River', name: 'St. Louis', state: 'Missouri', lat: 38.63, lon: -90.2, population: 161_000, port: 'river', note: 'The river city that hopes to beat Chicago to the western trade. No bridge crosses the Mississippi yet.', ships: { grain: 380, livestock: 110, merchandise: 60, passengers: 450 }, west: true, water: 'ohio' },
  // Small towns no trunk line reaches in 1865, for building to.
  { id: 'titusville', town: true, industry: 'oil', hilly: true, name: 'Titusville', state: 'Pennsylvania', lat: 41.63, lon: -79.67, population: 2_000, note: 'Oil Creek. Drake struck oil here in 1859, and the valley is a forest of derricks. The oil goes out by wagon and barge for want of a railroad.', ships: { merchandise: 220, passengers: 30 }, draws: { coal: 0.3 } },
  { id: 'scranton', town: true, industry: 'coal', hilly: true, name: 'Scranton', state: 'Pennsylvania', lat: 41.41, lon: -75.66, population: 9_200, note: 'Anthracite from the Lackawanna valley, and the Scrantons\' iron works.', ships: { coal: 900, passengers: 40 } },
  { id: 'williamsport', town: true, industry: 'lumber', hilly: true, name: 'Williamsport', state: 'Pennsylvania', lat: 41.24, lon: -77.0, population: 5_700, note: 'Sawmills on the West Branch of the Susquehanna, fed by log drives from the hemlock forests.', ships: { merchandise: 90, passengers: 30 } },
  { id: 'youngstown', town: true, industry: 'iron', name: 'Youngstown', state: 'Ohio', lat: 41.1, lon: -80.65, population: 2_800, note: 'Blast furnaces on the Mahoning, burning the local block coal.', ships: { merchandise: 60, coal: 120, passengers: 20 }, draws: { coal: 0.6 } },
  { id: 'akron', town: true, name: 'Akron', state: 'Ohio', lat: 41.08, lon: -81.52, population: 3_500, note: 'Mills and potteries on the Ohio and Erie Canal.', ships: { merchandise: 30, grain: 20, passengers: 25 } },
  { id: 'sandusky', town: true, name: 'Sandusky', state: 'Ohio', lat: 41.45, lon: -82.71, population: 8_400, port: 'lake', note: 'A lake port with a good harbor and an eye on the Toledo trade.', ships: { grain: 60, passengers: 30 }, water: 'lakes' },
  { id: 'oswego', town: true, name: 'Oswego', state: 'New York', lat: 43.46, lon: -76.51, population: 16_800, port: 'lake', note: 'Lake Ontario\'s grain port, with its own canal to the Erie.', ships: { merchandise: 30, passengers: 40 }, draws: { grain: 0.5 }, water: 'lakes' },
  { id: 'kalamazoo', town: true, name: 'Kalamazoo', state: 'Michigan', lat: 42.29, lon: -85.59, population: 6_000, ships: { grain: 90, passengers: 30 }, west: true },
  { id: 'lansing', town: true, name: 'Lansing', state: 'Michigan', lat: 42.73, lon: -84.55, population: 3_000, note: 'The new state capital, in the woods.', ships: { grain: 40, passengers: 20 }, west: true },
  { id: 'lafayette', town: true, name: 'Lafayette', state: 'Indiana', lat: 40.42, lon: -86.88, population: 9_400, note: 'On the Wabash and Erie Canal.', ships: { grain: 110, livestock: 20, passengers: 30 }, west: true },
  { id: 'springfield', town: true, name: 'Springfield', state: 'Illinois', lat: 39.8, lon: -89.65, population: 9_300, note: 'Lincoln\'s town, in the corn country.', ships: { grain: 130, livestock: 30, passengers: 40 }, west: true },
  { id: 'peoria', town: true, name: 'Peoria', state: 'Illinois', lat: 40.69, lon: -89.59, population: 14_000, note: 'Distilleries and grain on the Illinois River.', ships: { grain: 160, livestock: 30, passengers: 40 }, west: true },
];

const barons: Baron[] = [
  { id: 'vanderbilt', leaves: 1877, leavesMonth: 1, heir: 'wh-vanderbilt', leavesText: 'Cornelius Vanderbilt dies at 82, the richest man in America. His son William takes over the New York Central lines.', aims: { aggression: 0.8, raiding: 0.9, building: 0.1, pooling: 0.5, targets: ['ny-central', 'buffalo-state-line', 'cpa', 'cleveland-toledo', 'michigan-southern', 'michigan-central'], summary: 'Wants one company from New York to Chicago, and will buy it a road at a time. Answers a rate cut with a deeper one.' }, cash: 12_000_000, name: 'Cornelius Vanderbilt', born: 1794, color: '#1d3f6e', blurb: 'The Commodore. Made his fortune in steamboats and is now buying railroads. Holds the Hudson River and the Harlem, and wants the Central.' },
  { id: 'richmond', aims: { aggression: 0.3, raiding: 0, building: 0, pooling: 0.7, summary: 'Holds the Central together and keeps its traffic flowing to the Hudson boats.' }, leaves: 1866, leavesMonth: 8, leavesText: 'Dean Richmond dies at Samuel Tilden\'s house in New York. The Central\'s directors are left without a leader.', cash: 1_500_000, name: 'Dean Richmond', born: 1804, color: '#5a7fa6', blurb: 'President of the New York Central and the leader of its Buffalo and Albany directors. In poor health.' },
  { id: 'drew', leaves: 1876, leavesMonth: 3, leavesText: 'Daniel Drew files for bankruptcy. His speculations have finally caught up with him.', aims: { aggression: 0.5, raiding: 0.1, building: 0, pooling: 0.4, summary: 'Runs the Erie for his own speculations. Cares more about its share price than its trains.' }, cash: 3_000_000, name: 'Daniel Drew', born: 1797, color: '#7a1f1f', blurb: 'A former cattle drover who treats the Erie as his private trading account. The most feared bear on Wall Street.' },
  { id: 'thomson', leaves: 1874, leavesMonth: 5, heir: 'scott', leavesText: 'J. Edgar Thomson dies in Philadelphia. Tom Scott becomes president of the Pennsylvania.', aims: { aggression: 0.4, raiding: 0.6, building: 0.8, pooling: 0.7, targets: ['fort-wayne', 'cleveland-pittsburgh', 'columbus-indianapolis', 'camden-amboy'], plans: [['pennsylvania', 'pittsburgh', 'columbus'], ['pennsylvania', 'pittsburgh', 'wheeling']], summary: 'Means to carry the Pennsylvania to Chicago and St. Louis on lines it owns or leases, and to reach New York.' }, cash: 5_000_000, name: 'J. Edgar Thomson', born: 1808, color: '#2f5d2a', blurb: 'President of the Pennsylvania Railroad, an engineer who builds a well-run line. His vice president Tom Scott does the politics.' },
  { id: 'garrett', aims: { aggression: 0.6, raiding: 0.5, building: 0.8, pooling: 0.3, targets: ['central-ohio', 'columbus-indianapolis'], plans: [['baltimore-ohio', 'cumberland', 'pittsburgh'], ['central-ohio', 'columbus', 'fort-wayne'], ['central-ohio', 'fort-wayne', 'chicago']], summary: 'Pushes the B&O west to Chicago and into Pittsburgh, and fights anyone who cuts into Baltimore\'s trade.' }, cash: 3_000_000, name: 'John W. Garrett', born: 1820, color: '#9a6412', blurb: 'President of the Baltimore and Ohio. Kept it running for the Union through the war and means to push it west.' },
  { id: 'lockwood', leaves: 1869, leavesMonth: 10, leavesText: 'LeGrand Lockwood is ruined in the gold panic and has to give up his railroad stocks.', aims: { aggression: 0.3, raiding: 0.1, building: 0, pooling: 0.6, summary: 'Holds the Michigan Southern on borrowed money and needs its dividends.' }, cash: 2_000_000, name: 'LeGrand Lockwood', born: 1820, color: '#5b3a6e', blurb: 'A Wall Street banker with the controlling interest in the Michigan Southern. Lives large and borrows heavily.' },
  { id: 'forbes', aims: { aggression: 0.2, raiding: 0.2, building: 0.3, pooling: 0.9, plans: [['michigan-central', 'detroit', 'toledo']], summary: 'Runs the Michigan Central carefully and would rather pool than fight.' }, cash: 3_000_000, name: 'John Murray Forbes', born: 1813, color: '#2b6e6a', blurb: 'A Boston merchant who backs the Michigan Central with careful New England money.' },
  { id: 'gould', aims: { aggression: 0.9, raiding: 0.8, building: 0.4, pooling: 0.2, targets: ['erie', 'ohio-mississippi', 'cleveland-toledo'], plans: [['erie', 'dunkirk', 'cleveland']], summary: 'Takes the Erie and uses it to make war on everyone else. Breaks pools when it suits him.' }, takesOver: { railroad: 'erie', from: 'drew', year: 1868, month: 10, text: 'Jay Gould and James Fisk take the Erie from Daniel Drew, who is squeezed out of the stock he used to run.' }, cash: 500_000, name: 'Jay Gould', born: 1836, arrives: 1867, color: '#3a3a3a', blurb: 'A young speculator who will join the Erie board. Quiet, patient and ruthless.' },
  { id: 'fisk', leaves: 1872, leavesMonth: 1, heir: 'gould', leavesText: 'James Fisk is shot dead by Edward Stokes on the stairs of the Grand Central Hotel, over the actress Josie Mansfield.', aims: { aggression: 0.5, raiding: 0, building: 0, pooling: 0.2, summary: 'Gould\'s partner and showman. Works the press and the Erie\'s opera house offices.' }, cash: 300_000, name: 'James Fisk', born: 1834, arrives: 1867, color: '#3a3a3a', blurb: 'Jubilee Jim, a showman and stock operator who will join Gould on the Erie.' },
  { id: 'scott', heirOf: 'thomson', arrives: 1874, cash: 1_000_000, name: 'Thomas A. Scott', born: 1823, color: '#2f5d2a', blurb: 'The Pennsylvania\'s political fixer, now its president. Overreaches with the Texas and Pacific.', aims: { aggression: 0.6, raiding: 0.6, building: 0.6, pooling: 0.6, targets: ['fort-wayne', 'cleveland-pittsburgh', 'columbus-indianapolis'], plans: [['pennsylvania', 'pittsburgh', 'wheeling']], summary: 'Carries on Thomson\'s plans with more politics and less caution.' } },
  { id: 'wh-vanderbilt', heirOf: 'vanderbilt', arrives: 1877, cash: 2_000_000, name: 'William H. Vanderbilt', born: 1821, color: '#1d3f6e', blurb: 'The Commodore\'s son, long thought a dullard, who turns out to run railroads well.', aims: { aggression: 0.5, raiding: 0.6, building: 0.2, pooling: 0.8, targets: ['michigan-central', 'cleveland-toledo', 'michigan-southern'], summary: 'Holds his father\'s empire together and prefers pools to wars.' } },
];

const railroads: Railroad[] = [
  {
    id: 'hudson-river', name: 'Hudson River Railroad', short: 'Hudson River', gauge: 'standard', chartered: 1846,
    control: 'Cornelius Vanderbilt, president since 1864', baron: 'vanderbilt', stock: 7.0 * M, bonds: 6.4 * M, insiders: 0.38, condition: 0.75,
    segments: [{ from: 'new-york', to: 'albany', miles: 144, double: true }],
    blurb: 'Runs up the east bank of the Hudson. Its only rival for winter traffic is the Harlem, since the river freezes.',
  },
  {
    id: 'harlem', name: 'New York and Harlem Railroad', short: 'Harlem', gauge: 'standard', chartered: 1831,
    control: 'Cornelius Vanderbilt, after cornering its stock in 1863 and 1864', baron: 'vanderbilt', stock: 6.0 * M, bonds: 5.5 * M, insiders: 0.45, condition: 0.65,
    segments: [{ from: 'new-york', to: 'albany', miles: 153 }],
    blurb: 'Runs inland from New York to meet the Albany roads. Owns the only rail entrance to Manhattan below the Harlem River.',
  },
  {
    id: 'ny-central', name: 'New York Central Railroad', short: 'NY Central', gauge: 'standard', chartered: 1853,
    control: 'Dean Richmond and the Buffalo and Albany directors', baron: 'richmond', stock: 24.6 * M, bonds: 14.5 * M, insiders: 0.14, condition: 0.75, costFactor: 0.95, localFactor: 2,
    segments: [
      { from: 'albany', to: 'syracuse', miles: 148, double: true },
      { from: 'syracuse', to: 'rochester', miles: 81, double: true },
      { from: 'rochester', to: 'buffalo', miles: 69, double: true },
    ],
    blurb: 'Ten small roads joined in 1853 into the water-level route across New York. Hands its eastbound freight to Hudson steamboats in summer and to Vanderbilt\'s lines in winter.',
  },
  {
    id: 'erie', name: 'Erie Railway', short: 'Erie', gauge: 'broad', chartered: 1832,
    control: 'A board led by Robert Berdell, with Daniel Drew as treasurer and chief speculator', baron: 'drew', stock: 24.9 * M, bonds: 19.8 * M, insiders: 0.1, condition: 0.5, costFactor: 1.2, localFactor: 1.4,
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
    control: 'A board friendly to the New York Central', stock: 4.0 * M, bonds: 1.8 * M, insiders: 0.12,
    segments: [
      { from: 'buffalo', to: 'dunkirk', miles: 40 },
      { from: 'dunkirk', to: 'erie', miles: 48 },
    ],
    blurb: 'With the Erie and North East, the first link along the south shore of Lake Erie, joining Buffalo to the Ohio lines.',
  },
  {
    id: 'cpa', name: 'Cleveland, Painesville and Ashtabula Railroad', short: 'Cleveland & Erie', gauge: 'standard', chartered: 1848,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 1.5 * M, insiders: 0.12,
    segments: [{ from: 'erie', to: 'cleveland', miles: 95 }],
    blurb: 'A short, rich lake shore road that pays large dividends on the through traffic it carries.',
  },
  {
    id: 'cleveland-toledo', name: 'Cleveland and Toledo Railroad', short: 'Cleveland & Toledo', gauge: 'standard', chartered: 1853,
    control: 'Cleveland and New York shareholders', stock: 5.0 * M, bonds: 2.5 * M, insiders: 0.1,
    segments: [{ from: 'cleveland', to: 'toledo', miles: 113 }],
    blurb: 'Carries the lake shore route on from Cleveland to Toledo.',
  },
  {
    id: 'michigan-southern', name: 'Michigan Southern and Northern Indiana Railroad', short: 'Michigan Southern', gauge: 'standard', chartered: 1855,
    control: 'LeGrand Lockwood holds the controlling interest', baron: 'lockwood', stock: 9.0 * M, bonds: 9.5 * M, insiders: 0.25, condition: 0.65,
    segments: [
      { from: 'toledo', to: 'chicago', miles: 243 },
      { from: 'toledo', to: 'detroit', miles: 62 },
    ],
    blurb: 'The last link of the lake shore route into Chicago. Leases the Detroit, Monroe and Toledo.',
  },
  {
    id: 'michigan-central', name: 'Michigan Central Railroad', short: 'Michigan Central', gauge: 'standard', chartered: 1846,
    control: 'Boston investors led by John Murray Forbes', baron: 'forbes', stock: 8.5 * M, bonds: 6.0 * M, insiders: 0.28, condition: 0.75,
    segments: [{ from: 'detroit', to: 'chicago', miles: 284 }],
    blurb: 'Bought from the state of Michigan in 1846 and run on conservative Boston lines. Meets the Great Western of Canada at Detroit.',
  },
  {
    id: 'great-western-canada', name: 'Great Western Railway of Canada', short: 'Great Western', gauge: 'provincial', chartered: 1845,
    control: 'British shareholders, through a board in London', stock: 20.0 * M, bonds: 8.0 * M, insiders: 0.15, condition: 0.6,
    segments: [{ from: 'buffalo', to: 'detroit', miles: 229, via: [[-79.06, 43.11], [-79.87, 43.25], [-80.6, 43.15], [-81.25, 42.98], [-82.18, 42.4], [-83.0, 42.31]] }],
    blurb: 'A short cut across Canada West from the Niagara bridge to Windsor, on the five-and-a-half-foot Canadian gauge.',
  },
  {
    id: 'pennsylvania', name: 'Pennsylvania Railroad', short: 'Pennsylvania', gauge: 'standard', chartered: 1846,
    control: 'J. Edgar Thomson, president, with Tom Scott as vice president', baron: 'thomson', stock: 26.0 * M, bonds: 18.0 * M, insiders: 0.18, condition: 0.85, costFactor: 0.9,
    segments: [
      { from: 'philadelphia', to: 'harrisburg', miles: 105, double: true },
      { from: 'harrisburg', to: 'pittsburgh', miles: 249, double: true },
    ],
    blurb: 'Crosses the Alleghenies by the Horseshoe Curve. The best-engineered and best-managed road in the country.',
  },
  {
    id: 'fort-wayne', name: 'Pittsburgh, Fort Wayne and Chicago Railway', short: 'Fort Wayne', gauge: 'standard', chartered: 1856,
    control: 'George W. Cass and a board of New York and Pittsburgh men', stock: 11.5 * M, bonds: 15.0 * M, insiders: 0.1, condition: 0.65,
    segments: [
      { from: 'pittsburgh', to: 'fort-wayne', miles: 320 },
      { from: 'fort-wayne', to: 'chicago', miles: 148 },
    ],
    blurb: 'Carries the Pennsylvania\'s traffic on to Chicago. Reorganised after its 1859 bankruptcy and heavily bonded.',
  },
  {
    id: 'baltimore-ohio', name: 'Baltimore and Ohio Railroad', short: 'B&O', gauge: 'standard', chartered: 1827,
    control: 'John W. Garrett, president, with the city of Baltimore and the state of Maryland as large shareholders', baron: 'garrett', stock: 14.0 * M, bonds: 10.0 * M, insiders: 0.4, condition: 0.55,
    segments: [
      { from: 'baltimore', to: 'cumberland', miles: 178 },
      { from: 'cumberland', to: 'wheeling', miles: 201 },
    ],
    costFactor: 1.1,
    blurb: 'The first common carrier railroad in America. Fought over all through the war and now rebuilding its bridges.',
  },
  {
    id: 'central-ohio', name: 'Central Ohio Railroad', short: 'Central Ohio', gauge: 'standard', chartered: 1847,
    control: 'An Ohio board, much in debt and courted by the B&O', stock: 2.6 * M, bonds: 2.9 * M, insiders: 0.1, condition: 0.55,
    segments: [{ from: 'wheeling', to: 'columbus', miles: 137 }],
    blurb: 'Carries the B&O\'s traffic from the Ohio River to Columbus. Too weak to stand alone for long.',
  },
  {
    id: 'northern-central', name: 'Northern Central Railway', short: 'Northern Central', gauge: 'standard', chartered: 1854,
    control: 'Pennsylvania Railroad interests, with Simon Cameron on the board', baron: 'thomson', stock: 5.0 * M, bonds: 5.5 * M, insiders: 0.35,
    segments: [
      { from: 'baltimore', to: 'harrisburg', miles: 85 },
      { from: 'harrisburg', to: 'elmira', miles: 180 },
    ],
    blurb: 'Brings Pennsylvania coal north to Elmira and gives the Pennsylvania a back door into Baltimore.',
  },
  {
    id: 'camden-amboy', name: 'Camden and Amboy Railroad', short: 'Camden & Amboy', gauge: 'standard', chartered: 1830,
    control: 'The Stevens family, under a monopoly granted by New Jersey', stock: 9.0 * M, bonds: 10.0 * M, insiders: 0.3, condition: 0.75, rateIndex: 1.15,
    segments: [{ from: 'philadelphia', to: 'new-york', miles: 90, double: true }],
    blurb: 'Holds a legal monopoly of rail traffic across New Jersey between New York and Philadelphia, and charges for it.',
  },
  {
    id: 'pwb', name: 'Philadelphia, Wilmington and Baltimore Railroad', short: 'Phila. & Baltimore', gauge: 'standard', chartered: 1836,
    control: 'Boston and Philadelphia shareholders', stock: 7.5 * M, bonds: 2.0 * M, insiders: 0.12, condition: 0.75,
    segments: [{ from: 'philadelphia', to: 'baltimore', miles: 98, double: true }],
    blurb: 'The link between the North and Washington, busy and profitable after carrying the armies through the war.',
  },
  {
    id: 'cleveland-pittsburgh', name: 'Cleveland and Pittsburgh Railroad', short: 'Cleveland & Pitts.', gauge: 'standard', chartered: 1836,
    control: 'Cleveland and Pittsburgh directors', stock: 5.5 * M, bonds: 4.0 * M, insiders: 0.1,
    segments: [{ from: 'cleveland', to: 'pittsburgh', miles: 150 }],
    blurb: 'Brings lake ore and grain to Pittsburgh, and coal back to the lake.',
  },
  {
    id: 'ccc', name: 'Cleveland, Columbus and Cincinnati Railroad', short: 'Cleveland & Columbus', gauge: 'standard', chartered: 1845,
    control: 'Cleveland directors', stock: 5.0 * M, bonds: 0.8 * M, insiders: 0.12,
    segments: [{ from: 'cleveland', to: 'columbus', miles: 138 }],
    blurb: 'A cheaply built, lightly bonded road that pays a steady dividend.',
  },
  {
    id: 'little-miami', name: 'Little Miami Railroad', short: 'Little Miami', gauge: 'standard', chartered: 1836,
    control: 'Cincinnati directors', stock: 3.6 * M, bonds: 1.4 * M, insiders: 0.12,
    segments: [{ from: 'columbus', to: 'cincinnati', miles: 120 }],
    blurb: 'Joins Cincinnati to Columbus with the Columbus and Xenia.',
  },
  {
    id: 'columbus-indianapolis', name: 'Columbus and Indianapolis Central Railway', short: 'Columbus & Indianapolis', gauge: 'standard', chartered: 1864,
    control: 'A local board', stock: 4.5 * M, bonds: 5.0 * M, insiders: 0.08, condition: 0.6,
    segments: [{ from: 'columbus', to: 'indianapolis', miles: 188 }],
    blurb: 'A new combination of Ohio and Indiana lines heading west from Columbus.',
  },
  {
    id: 'indianapolis-cincinnati', name: 'Indianapolis and Cincinnati Railroad', short: 'Indianapolis & Cincinnati', gauge: 'standard', chartered: 1853,
    control: 'A local board', stock: 1.9 * M, bonds: 2.0 * M, insiders: 0.1,
    segments: [{ from: 'cincinnati', to: 'indianapolis', miles: 110 }],
    blurb: 'Joins Cincinnati to the Indiana capital.',
  },
  {
    id: 'terre-haute-alton', name: 'Terre Haute, Alton and St. Louis Railroad', short: 'Terre Haute & St. Louis', gauge: 'standard', chartered: 1854,
    control: 'A board of eastern bondholders', stock: 4.0 * M, bonds: 6.0 * M, insiders: 0.08,
    segments: [{ from: 'indianapolis', to: 'st-louis', miles: 262 }],
    blurb: 'With the Terre Haute and Richmond, the through route from Indianapolis to the Mississippi.',
  },
  {
    id: 'ohio-mississippi', name: 'Ohio and Mississippi Railroad', short: 'Ohio & Mississippi', gauge: 'broad', chartered: 1848,
    control: 'Bondholders in New York and London, after years in receivership', stock: 20.0 * M, bonds: 12.0 * M, insiders: 0.06, condition: 0.5,
    segments: [{ from: 'cincinnati', to: 'st-louis', miles: 340 }],
    blurb: 'Built on the six-foot gauge to match the Erie. A direct line to St. Louis that has never paid its way.',
  },
  {
    id: 'chicago-alton', name: 'Chicago and Alton Railroad', short: 'Chicago & Alton', gauge: 'standard', chartered: 1847,
    control: 'Timothy Blackstone and a Chicago board', stock: 6.0 * M, bonds: 6.0 * M, insiders: 0.15,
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
