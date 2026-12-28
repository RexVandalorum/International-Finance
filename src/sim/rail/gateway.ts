import { GATEWAY } from './era';
import { FOUNDINGS, PACKS, PRICES, REVIVALS, UNIONS, type Founding, type Revival, type Union } from './indiana';

// The Gateway to Chicago's history, run by Railroad Fever's engine
// (indiana.ts): the roads of the Old Northwest got up on their dates, the old
// charters revived, the trunk lines' track arriving from beyond the map, and
// the consolidations and leases that made every local road part of a system.
//
// Indiana's own roads come from Railroad Fever, on their dates from 1847,
// with the routes the wider map lets them run.

const M = 1_000_000;

const fever = (id: string, also: Partial<Founding> = {}): Founding => ({ ...FOUNDINGS.find((f) => f.id === id)!, ...also });

const FOUNDED: Founding[] = [
  fever('terre-haute-richmond', { month: 2 }),
  fever('peru-indianapolis', { year: 1847, month: 4, route: ['indianapolis', 'kokomo', 'peru'] }),
  {
    id: 'chicago-alton', year: 1847, month: 2, name: 'Alton and Sangamon Railroad', short: 'Alton & Sangamon', control: 'Alton merchants, with Boston money behind them',
    capital: 1.2 * M, paid: 0.3, county: 0.05 * M, route: ['alton', 'springfield', 'bloomington-il', 'joliet', 'chicago'],
    blurb: 'Chartered by Alton men to bring the Sangamon country\'s wheat to their wharves instead of St. Louis\'s. Its friends already speak of running it on to Chicago and the lake.',
    news: 'The legislature charters the Alton and Sangamon Railroad, from the Mississippi at Alton to the capital at Springfield. Alton means to take the trade of central Illinois from St. Louis.',
  },
  {
    id: 'milwaukee-prairie', year: 1847, month: 3, name: 'Milwaukee and Waukesha Railroad', short: 'Milwaukee & Waukesha', control: 'Byron Kilbourn and a Milwaukee board',
    capital: 0.8 * M, paid: 0.2, county: 0.06 * M, route: ['milwaukee', 'waukesha', 'madison-wi', 'prairie-du-chien'],
    blurb: 'Chartered by the territory to run from the lake at Milwaukee to the Mississippi at Prairie du Chien, so that Wisconsin\'s wheat need never see Chicago. The farmers along the line mortgage their farms for its stock.',
    news: 'Milwaukee charters a railroad to the Mississippi. Byron Kilbourn and the Milwaukee merchants mean the wheat of Wisconsin to come to their lake port, not Chicago\'s.',
  },
  fever('new-albany-salem'),
  {
    id: 'great-western-canada', year: 1847, month: 10, name: 'Great Western Railway of Canada', short: 'Great Western', control: 'Sir Allan MacNab and a Hamilton board, with Michigan Central and New York men behind them',
    capital: 5 * M, paid: 0.3, county: 0.2 * M, gauge: 'provincial', route: ['buffalo', 'st-catharines', 'hamilton', 'london-on', 'chatham-on', 'detroit'], more: [['hamilton', 'toronto'], ['london-on', 'sarnia']],
    blurb: 'The short way from New York to the West, across Canada West from the Niagara River to the Detroit River. Boston and New York men who own the Michigan Central want it built, because it will hand their road the trains of the New York Central.',
    news: 'Sir Allan MacNab turns the first sod of the Great Western Railway at London, Canada West. It is to run from the Niagara River by Hamilton and London to the Detroit River, the shortest line from New York to Chicago.',
  },
  {
    id: 'ohio-pennsylvania', year: 1848, month: 4, name: 'Ohio and Pennsylvania Railroad', short: 'Ohio & Pennsylvania', control: 'A Pittsburgh board, with Philadelphia friends',
    capital: 4 * M, paid: 0.4, county: 0.15 * M, route: ['pittsburgh', 'alliance', 'massillon', 'wooster', 'mansfield', 'crestline'],
    blurb: 'Chartered by Ohio and Pennsylvania to run west from Pittsburgh across the wheat country of Stark and Wayne to Crestline, where it will meet whatever road the West builds toward it.',
    news: 'Pittsburgh charters the Ohio and Pennsylvania Railroad, to run west through Massillon to the middle of Ohio. The Pennsylvania road, still in the mountains, is a friend.',
  },
  fever('jeffersonville'),
  fever('lafayette-indianapolis'),
  fever('ohio-mississippi', { route: ['cincinnati', 'lawrenceburg', 'north-vernon', 'vincennes', 'olney', 'east-st-louis'] }),
  fever('bellefontaine', { route: ['indianapolis', 'muncie', 'union-city', 'bellefontaine'] }),
  {
    id: 'ccc', year: 1848, month: 8, name: 'Cleveland, Columbus and Cincinnati Railroad', short: 'Cleveland, Col. & Cin.', control: 'Alfred Kelley and a Cleveland board',
    capital: 1.8 * M, paid: 0.35, county: 0.1 * M, route: ['cleveland', 'crestline', 'delaware-oh', 'columbus-oh'],
    blurb: 'An old charter of 1836 revived by Alfred Kelley, who built Ohio\'s canals. It will join the lake at Cleveland to the capital, and by the Little Miami and the Columbus and Xenia to Cincinnati.',
    news: 'Alfred Kelley revives the Cleveland, Columbus and Cincinnati charter and canvasses Cleveland for its stock, a street at a time. The city votes two hundred thousand dollars.',
  },
  {
    id: 'cleveland-pittsburgh', year: 1848, month: 10, name: 'Cleveland and Pittsburgh Railroad', short: 'Cleveland & Pittsburgh', control: 'A Cleveland board',
    capital: 1.5 * M, paid: 0.3, county: 0.08 * M, route: ['cleveland', 'alliance', 'pittsburgh'],
    blurb: 'Chartered to carry Pittsburgh\'s coal and iron to the lake at Cleveland, and the lake\'s ore and grain back.',
    news: 'Cleveland men charter a railroad to Pittsburgh, by Hudson and Ravenna to the Ohio River.',
  },
  fever('evansville-illinois'),
  {
    id: 'cbq', year: 1849, month: 2, name: 'Aurora Branch Railroad', short: 'Aurora Branch', control: 'Aurora farmers and millers',
    capital: 0.8 * M, paid: 0.45, route: ['aurora-il', 'chicago'], more: [['aurora-il', 'mendota', 'galesburg', 'burlington']],
    blurb: 'Twelve miles of second-hand strap iron, chartered to join Aurora to the Galena road at Turner\'s Junction. Its charter lets it go a good deal further, and a good deal further is where it will go.',
    news: 'Aurora charters a branch railroad to meet the Galena road and get its wheat to Chicago. It buys the Galena\'s old strap iron and a second-hand engine called the Pioneer.',
  },
  fever('cincinnati-hamilton-dayton', { route: ['cincinnati', 'hamilton-oh', 'dayton'] }),
  {
    id: 'columbus-xenia', year: 1849, month: 6, name: 'Columbus and Xenia Railroad', short: 'Columbus & Xenia', control: 'A Columbus board, working with the Little Miami',
    capital: 0.8 * M, paid: 0.4, route: ['columbus-oh', 'xenia'],
    blurb: 'Fifty-five miles of easy prairie between the capital and the Little Miami at Xenia, which will make the first line from Cincinnati to the lake when the Cleveland road reaches Columbus.',
    news: 'The Columbus and Xenia Railroad is organized to carry the Little Miami\'s line on from Xenia to the capital.',
  },
  fever('columbus-piqua', { route: ['columbus-oh', 'urbana-oh', 'piqua', 'union-city'] }),
  {
    id: 'buffalo-state-line', year: 1849, month: 10, name: 'Buffalo and State Line Railroad', short: 'Buffalo & State Line', control: 'A Buffalo board, close to Erastus Corning',
    capital: 1.4 * M, paid: 0.35, route: ['buffalo', 'dunkirk', 'erie'],
    blurb: 'Chartered by Buffalo men to carry the Albany roads\' line west along the lake shore into Pennsylvania, and from there by whatever Erie will allow to Ohio. Erie means to make every train change cars there.',
    news: 'Buffalo charters a railroad west along the lake to the Pennsylvania line. Erie, which means to be the end of every line, is not consulted.',
  },
  {
    id: 'cpa', year: 1850, month: 2, name: 'Cleveland, Painesville and Ashtabula Railroad', short: 'Cleveland, P. & A.', control: 'A Cleveland board, with Alfred Kelley as its president',
    capital: 1.5 * M, paid: 0.4, county: 0.05 * M, route: ['cleveland', 'painesville', 'ashtabula', 'erie'],
    blurb: 'The lake shore road east from Cleveland to the Pennsylvania line and on to Erie, the last link from Chicago to Buffalo along the lakes.',
    news: 'The Cleveland, Painesville and Ashtabula is organized to build the lake shore road east to Erie. Its engineers mean to run their four-foot-ten gauge right through, if Erie will let them.',
  },
  {
    id: 'cleveland-toledo', year: 1850, month: 3, name: 'Junction Railroad', short: 'Junction', control: 'A Cleveland and Toledo board',
    capital: 1.6 * M, paid: 0.3, county: 0.06 * M, route: ['cleveland', 'elyria', 'norwalk-oh', 'fremont-oh', 'toledo'],
    blurb: 'The lake shore road west from Cleveland to Toledo, where it will meet the Michigan Southern. Two companies, the Junction and the Toledo, Norwalk and Cleveland, are racing to build it.',
    news: 'The Junction Railroad is chartered to carry the lake shore line west from Cleveland to Toledo and the Michigan Southern.',
  },
  {
    id: 'central-ohio', year: 1850, month: 5, name: 'Central Ohio Railroad', short: 'Central Ohio', control: 'A Zanesville and Newark board',
    capital: 2 * M, paid: 0.3, county: 0.12 * M, route: ['wheeling', 'cambridge-oh', 'zanesville', 'newark-oh', 'columbus-oh'],
    blurb: 'Chartered from the Ohio River opposite Wheeling to Columbus, along the National Road, to carry the Baltimore and Ohio\'s traffic west when it reaches the river.',
    news: 'Zanesville and Newark charter the Central Ohio Railroad, from the river opposite Wheeling to the capital. They are counting on the Baltimore road.',
  },
  fever('dayton-western'),
  fever('ohio-indiana', { route: ['crestline', 'bucyrus', 'lima', 'van-wert', 'fort-wayne'] }),
  {
    id: 'mississippi-missouri', year: 1853, month: 2, name: 'Mississippi and Missouri Railroad', short: 'Mississippi & Missouri', control: 'Henry Farnam and the Rock Island\'s New York men',
    capital: 3 * M, paid: 0.25, county: 0.15 * M, route: ['davenport', 'iowa-city', 'newton-ia', 'des-moines'], more: [['davenport', 'muscatine']],
    blurb: 'The Rock Island\'s road across Iowa, chartered before there is a bridge to carry the Rock Island\'s trains over the river to it. Its promoters talk of the Missouri, and of the Pacific beyond it.',
    news: 'The Mississippi and Missouri Railroad is organized at Davenport to cross Iowa from the river to Council Bluffs. Iowa City promises fifty thousand dollars if the line reaches the capital by the first of January, 1856.',
  },
  {
    id: 'illinois-central', year: 1851, month: 2, name: 'Illinois Central Railroad', short: 'Illinois Central', control: 'Robert Rantoul, Robert Schuyler and a board of New York and Boston capitalists',
    capital: 9 * M, paid: 0.3, route: ['cairo', 'centralia', 'vandalia', 'pana', 'decatur-il', 'bloomington-il', 'lasalle', 'mendota', 'dixon', 'freeport', 'galena'],
    more: [['centralia', 'effingham', 'mattoon', 'urbana-il', 'kankakee', 'chicago']],
    blurb: 'The first land-grant railroad, with two and a half million acres from Congress, alternate sections along seven hundred miles from Cairo to Galena with a branch to Chicago. The longest railroad in the world when it is finished, and seven percent of its earnings go to the state for ever.',
    news: 'The Illinois Central Railroad is chartered and given two and a half million acres of the public land. Its Boston and New York directors mean to sell the land to pay for the road, and Illinois to settlers who will pay its freights.',
  },
  {
    id: 'rock-island', year: 1851, month: 2, name: 'Chicago and Rock Island Railroad', short: 'Rock Island', control: 'Henry Farnam and Joseph Sheffield, contractors, with New York money',
    capital: 2.5 * M, paid: 0.35, county: 0.1 * M, route: ['chicago', 'joliet', 'morris-il', 'ottawa-il', 'lasalle', 'rock-island', 'davenport'],
    blurb: 'Chartered to run from Chicago by the valley of the Illinois to the Mississippi at Rock Island, the first railroad to reach the great river from the East. Its builders mean to bridge it.',
    news: 'The Rock Island and La Salle charter is enlarged to run from Chicago to the Mississippi, and Farnam and Sheffield, who built the Michigan Southern, take the contract for the whole line.',
  },
  {
    id: 'chicago-milwaukee', year: 1851, month: 6, name: 'Illinois Parallel Railroad', short: 'Illinois Parallel', control: 'A Chicago and Waukegan board',
    capital: 1.2 * M, paid: 0.3, county: 0.05 * M, route: ['chicago', 'waukegan', 'racine', 'milwaukee'],
    blurb: 'Chartered to run up the lake shore from Chicago to the Wisconsin line, where a Wisconsin company will carry it on to Milwaukee.',
    news: 'Chicago and Waukegan men charter a railroad up the lake shore toward Milwaukee.',
  },
  {
    id: 'dayton-michigan', year: 1851, month: 7, name: 'Dayton and Michigan Railroad', short: 'Dayton & Michigan', control: 'A Dayton board',
    capital: 1.5 * M, paid: 0.25, county: 0.1 * M, route: ['dayton', 'piqua', 'sidney-oh', 'lima', 'findlay', 'toledo'],
    blurb: 'Chartered to give Dayton its own road to the lake at Toledo, up the Miami valley and across the Black Swamp.',
    news: 'Dayton charters a railroad north to Toledo by the canal towns of the Miami valley.',
  },
  {
    id: 'marietta-cincinnati', year: 1851, month: 3, name: 'Marietta and Cincinnati Railroad', short: 'Marietta & Cincinnati', control: 'A Marietta and Chillicothe board, with Baltimore friends',
    capital: 2.5 * M, paid: 0.25, county: 0.15 * M, route: ['marietta', 'chillicothe', 'cincinnati'],
    blurb: 'Chartered from the Ohio at Marietta to Cincinnati across the hill country of the south, to meet the Baltimore and Ohio\'s Parkersburg branch and give Baltimore a straight line to Cincinnati.',
    news: 'Marietta and Chillicothe charter a railroad to Cincinnati. Baltimore, which is building a branch to Parkersburg, promises to help.',
  },
  {
    id: 'steubenville-indiana', year: 1851, month: 9, name: 'Steubenville and Indiana Railroad', short: 'Steubenville & Indiana', control: 'A Steubenville board',
    capital: 1.5 * M, paid: 0.25, county: 0.1 * M, route: ['steubenville', 'newark-oh'],
    blurb: 'Chartered from the Ohio at Steubenville west by Cadiz and Coshocton to Newark, on the shortest line from Pittsburgh to Columbus and the West.',
    news: 'Steubenville charters a railroad west to Newark and the Central Ohio, on the straight line from Pittsburgh to the Indiana line.',
  },
  {
    id: 'burlington-missouri', year: 1852, month: 1, name: 'Burlington and Missouri River Railroad', short: 'Burlington & Missouri', control: 'A Burlington board',
    capital: 1.5 * M, paid: 0.35, county: 0.1 * M, route: ['burlington', 'mount-pleasant', 'ottumwa'],
    blurb: 'Chartered at Burlington to cross southern Iowa to the Missouri River. It has a survey, a board, and the promise of a land grant from Congress if it ever lays a rail.',
    news: 'Burlington men charter a railroad west to the Missouri River, to meet whatever road comes from Chicago to the other bank.',
  },
  fever('indiana-central', { route: ['indianapolis', 'richmond'] }),
  {
    id: 'buffalo-lake-huron', year: 1851, month: 6, name: 'Buffalo, Brantford and Goderich Railway', short: 'Buffalo & Goderich', control: 'Buffalo merchants and the town of Brantford',
    capital: 2 * M, paid: 0.25, county: 0.1 * M, gauge: 'provincial', route: ['buffalo', 'stratford-on', 'goderich'],
    blurb: 'A road from Buffalo across Canada West to Goderich on Lake Huron, to bring the grain of the upper lakes to Buffalo without the long way round by Detroit.',
    news: 'Buffalo men and the town of Brantford get up the Buffalo, Brantford and Goderich Railway, from Fort Erie across the peninsula to Lake Huron. The upper lake boats are to unload at Goderich.',
  },
  fever('fort-wayne-chicago'),
  fever('toledo-wabash', { route: ['toledo', 'defiance', 'fort-wayne', 'huntington', 'peru', 'logansport', 'lafayette', 'danville'] }),
  fever('cincinnati-chicago', { route: ['richmond', 'new-castle', 'kokomo', 'logansport'] }),
  fever('terre-haute-alton', { route: ['terre-haute', 'mattoon', 'pana', 'alton'] }),
  {
    id: 'chicago-north-western', year: 1855, month: 3, name: 'Chicago, St. Paul and Fond du Lac Railroad', short: 'Chicago, St. Paul & F. du L.', control: 'A Chicago and Janesville board',
    capital: 2.5 * M, paid: 0.25, county: 0.1 * M, route: ['chicago', 'janesville', 'watertown-wi'],
    blurb: 'Chartered to run from Chicago north through Janesville and Fond du Lac to Lake Superior and St. Paul. It has twenty-five miles of track in Wisconsin and a great deal of hope.',
    news: 'The Rock River Valley Union and the Illinois and Wisconsin are joined as the Chicago, St. Paul and Fond du Lac, to run from Chicago to Lake Superior.',
  },
  {
    id: 'atlantic-great-western', year: 1858, month: 4, gauge: 'broad', name: 'Atlantic and Great Western Railroad', short: 'Atlantic & Great Western', control: 'James McHenry of London, with English money, for the Erie\'s friends',
    capital: 6 * M, paid: 0.3, route: ['meadville', 'akron', 'mansfield', 'crestline', 'dayton'],
    blurb: 'A six-foot road chartered to carry the Erie\'s gauge from the Pennsylvania oil country across Ohio to Dayton, where the Cincinnati, Hamilton and Dayton and the Ohio and Mississippi will take it on to Cincinnati and St. Louis without a change of cars.',
    news: 'James McHenry, an Englishman with a fortune in Liverpool, organizes the Atlantic and Great Western to carry the Erie\'s broad gauge to Dayton. London will find the money.',
  },
  {
    id: 'cedar-rapids-missouri', year: 1859, month: 4, name: 'Chicago, Iowa and Nebraska Railroad', short: 'Chicago, Iowa & Nebraska', control: 'A Clinton board, friendly to the Galena road',
    capital: 1.5 * M, paid: 0.25, county: 0.08 * M, route: ['clinton', 'cedar-rapids'],
    blurb: 'Chartered from the Mississippi at Clinton, opposite the Galena road\'s Fulton branch, west to Cedar Rapids and on to the Missouri.',
    news: 'Clinton men organize a railroad west to Cedar Rapids, to carry the Galena road\'s line across Iowa.',
  },
  fever('indianapolis-vincennes'),
];

/** The local roads that take up their routes again, and the trunk lines whose track comes over the edge of the map. */
const REVIVED: Revival[] = [
  { ...REVIVALS.find((r) => r.id === 'madison-indianapolis')!, year: 1847, month: 3, raise: 0.15 * M, route: ['franklin', 'indianapolis'], news: 'The Madison road lets the last contracts for the twenty miles from Franklin to Indianapolis. It will be the first railroad into the capital of Indiana, and for five years the only one.' },
  { ...REVIVALS.find((r) => r.id === 'michigan-southern')!, month: 3, raise: 1 * M, route: ['hillsdale', 'coldwater-mi', 'white-pigeon', 'elkhart', 'south-bend', 'laporte', 'chicago'] },
  {
    id: 'michigan-central', year: 1847, month: 4, raise: 1.5 * M, route: ['kalamazoo', 'niles', 'michigan-city', 'chicago'],
    news: 'The Boston owners of the Michigan Central relay the line from Detroit with heavy T-rail and send their engineers west from Kalamazoo to the lake at New Buffalo, and from there round the lake to Chicago, if Indiana and Illinois will give them charters.',
  },
  {
    id: 'mad-river', year: 1847, month: 5, raise: 0.5 * M, route: ['kenton-oh', 'bellefontaine', 'urbana-oh', 'springfield-oh'],
    news: 'The Mad River road raises new money in New York to carry its line on from Kenton to Springfield, where it will meet the Little Miami and make one road from Cincinnati to the lake.',
  },
  {
    id: 'galena-chicago', year: 1847, month: 9, raise: 0.6 * M, route: ['chicago', 'elgin', 'rockford', 'freeport'],
    news: 'William Ogden and J. Young Scammon ride the country west of Chicago in a buggy, selling Galena and Chicago Union stock to farmers a share or two at a time. They raise enough to begin, and order second-hand strap iron and an old engine called the Pioneer.',
  },
  {
    id: 'louisville-lexington', year: 1849, month: 4, raise: 0.6 * M, route: ['frankfort-ky', 'shelbyville-ky', 'louisville'], rename: 'Louisville and Frankfort Railroad',
    news: 'The Lexington road\'s line is to be carried on from Frankfort to Louisville by a new company, the Louisville and Frankfort, with the city of Louisville subscribing.',
  },
  {
    id: 'mansfield-sandusky', year: 1850, month: 8, raise: 0.4 * M, route: ['mansfield', 'mount-vernon-oh', 'newark-oh'],
    news: 'The Mansfield road\'s friends at Mount Vernon and Newark subscribe to carry it south to the Ohio Canal and the National Road.',
  },
  // The trunk lines arrive.
  {
    id: 'erie', year: 1851, month: 5, raise: 0, route: [], track: [{ from: 'east-erie', to: 'dunkirk', miles: 446 }],
    news: 'The New York and Erie opens to Dunkirk, four hundred and forty-six miles from the Hudson, the longest railroad in the world. President Fillmore and Daniel Webster ride the first train, Webster in a rocking chair on a flat car so he can see the country. The West has its first through line to the sea.',
  },
  {
    id: 'pennsylvania', year: 1852, month: 12, raise: 0, route: [], track: [{ from: 'east-pennsylvania', to: 'pittsburgh', miles: 355 }],
    news: 'The Pennsylvania Railroad\'s trains run through from Philadelphia to Pittsburgh, by the state\'s inclined planes over the summit until its own tunnel is done. The Pittsburgh roads to the West have a trunk line to feed, and to be bought by.',
  },
  {
    id: 'baltimore-ohio', year: 1853, month: 1, raise: 0, route: [], track: [{ from: 'east-baltimore', to: 'wheeling', miles: 379 }],
    news: 'The Baltimore and Ohio reaches the Ohio River at Wheeling, twenty-five years after Charles Carroll turned its first sod. Its trains have climbed the Alleghenies on grades no engineer in Europe would allow.',
  },
  {
    id: 'northern-cross', year: 1853, month: 5, raise: 0.8 * M, route: ['springfield', 'decatur-il', 'danville'], rename: 'Great Western Railroad of Illinois',
    news: 'The old Northern Cross, sold by the state for a song and sold again, is reorganized as the Great Western Railroad of Illinois, to cross the state from the Illinois River by Springfield and Decatur to the Indiana line.',
  },
  {
    id: 'detroit-pontiac', year: 1855, month: 8, raise: 1.5 * M, route: ['pontiac-mi', 'grand-rapids', 'grand-haven'], rename: 'Detroit and Milwaukee Railway',
    news: 'The Detroit and Pontiac is joined to a new company with English money, the Detroit and Milwaukee, to cross Michigan to Grand Haven and the Milwaukee boats. The Great Western of Canada stands behind it.',
  },
  {
    id: 'grand-trunk', year: 1856, month: 10, raise: 0, route: [], track: [{ from: 'east-montreal', to: 'toronto', miles: 333 }],
    news: 'The Grand Trunk opens from Montreal along the north shore of Lake Ontario to Toronto. Its English contractors have built it well and dear, and its English shareholders have yet to see a dividend.',
  },
  {
    id: 'grand-trunk', year: 1857, month: 6, raise: 3 * M, route: ['toronto', 'guelph', 'stratford-on', 'sarnia', 'detroit'], key: 'revive-grand-trunk-sarnia',
    news: 'The Grand Trunk lets the contracts west of Toronto, by Guelph and Stratford to Sarnia on the St. Clair River and across it to Detroit. It means to have the traffic of Michigan for the St. Lawrence.',
  },
  {
    id: 'grand-trunk', year: 1868, month: 6, raise: 5 * M, route: ['sarnia', 'flint', 'lansing', 'battle-creek', 'south-bend', 'valparaiso', 'chicago'], key: 'revive-grand-trunk-chicago',
    news: 'The Grand Trunk takes up the little roads building across Michigan from the St. Clair River by Flint and Lansing to Battle Creek, and means to carry them on round the lake to Chicago. Its trains will not stop at Detroit to be handed to the Michigan Central.',
  },
  {
    id: 'atlantic-great-western', year: 1862, month: 10, raise: 1 * M, route: [], track: [{ from: 'east-erie', to: 'meadville', miles: 470 }], key: 'revive-atlantic-great-western-erie',
    news: 'The Atlantic and Great Western joins the Erie at Salamanca, and six-foot trains run from the Hudson through the oil country to Meadville. The Erie has a line to the West it can call its own gauge.',
  },
  {
    id: 'baltimore-ohio', year: 1872, month: 3, raise: 4 * M, route: ['mansfield', 'defiance', 'plymouth', 'valparaiso', 'chicago'], key: 'revive-baltimore-ohio-chicago',
    news: 'John W. Garrett lets the contracts for the Baltimore and Ohio\'s own road to Chicago, from the Sandusky line across the Black Swamp and northern Indiana. Baltimore will not be left on the Ohio while New York and Philadelphia go to the lake.',
  },
];

/** The consolidations, leases and new names of history. */
const fromFever = (key: string, also: Partial<Union> = {}): Union => ({ ...UNIONS.find((u) => u.key === key)!, ...also });
const JOINED: Union[] = [
  fromFever('ms-ek'),
  { key: 'cba-name', year: 1852, month: 6, buyer: 'cbq', rename: 'Chicago and Aurora Railroad', lessee: 'forbes', text: 'John Murray Forbes and the Michigan Central\'s Boston men buy into the Aurora Branch, give it a new name, the Chicago and Aurora, and send it west across the prairie to the Mississippi, to feed their road to Detroit.' },
  fromFever('icin-name'),
  { key: 'nyc', year: 1853, month: 5, buyer: 'ny-central', rename: 'New York Central Railroad', text: 'The legislature lets the ten little roads from Albany to Buffalo consolidate. They are one company, the New York Central, three hundred miles long and the largest corporation in America, with Erastus Corning at its head.' },
  fromFever('msni-name'),
  { key: 'cbq-name', year: 1855, month: 2, buyer: 'cbq', rename: 'Chicago, Burlington and Quincy Railroad', text: 'The Chicago and Aurora and the roads it has gathered beyond it are joined as the Chicago, Burlington and Quincy, from Chicago to the Mississippi at Burlington and Quincy.' },
  { key: 'pfwc', year: 1856, month: 8, buyer: 'ohio-pennsylvania', target: 'ohio-indiana', rename: 'Pittsburgh, Fort Wayne and Chicago Railroad', text: 'Consolidation. The Ohio and Pennsylvania, the Ohio and Indiana and the Fort Wayne and Chicago are made one company, the Pittsburgh, Fort Wayne and Chicago, under Pittsburgh management, from the Monongahela to Lake Michigan.' },
  { key: 'pfwc-2', year: 1856, month: 8, buyer: 'ohio-pennsylvania', target: 'fort-wayne-chicago', text: 'The Fort Wayne and Chicago\'s unfinished line across northern Indiana goes into the consolidated road.' },
  { key: 'ca-name', year: 1857, month: 10, buyer: 'chicago-alton', rename: 'Chicago, Alton and St. Louis Railroad', text: 'The Alton road, reorganized after the panic by its bondholders, takes the name of the cities it joins, the Chicago, Alton and St. Louis.' },
  fromFever('tww-name'),
  { key: 'cnw', year: 1859, month: 6, buyer: 'chicago-north-western', rename: 'Chicago and North Western Railway', lessee: 'ogden', text: 'The bankrupt Chicago, St. Paul and Fond du Lac is sold under foreclosure and bought by its bondholders, who make William B. Ogden president and call it the Chicago and North Western.' },
  fromFever('cic'),
  { key: 'cnw-gcu', year: 1864, month: 6, buyer: 'chicago-north-western', target: 'galena-chicago', text: 'Consolidation. The Galena and Chicago Union, Chicago\'s first railroad, is merged into the Chicago and North Western, which has every road north and west of the city.' },
  fromFever('thi-name'),
  { key: 'blh-name', year: 1856, month: 4, buyer: 'buffalo-lake-huron', rename: 'Buffalo and Lake Huron Railway', text: 'The Buffalo, Brantford and Goderich, out of money, is sold to English shareholders, who call it the Buffalo and Lake Huron and promise to finish it to Goderich.' },
  { key: 'gt-blh', year: 1864, month: 7, buyer: 'grand-trunk', target: 'buffalo-lake-huron', text: 'The Grand Trunk takes the Buffalo and Lake Huron on a perpetual lease, and has its own way from Lake Huron to Buffalo and the New York roads.' },
  { key: 'bo-co', year: 1866, month: 3, buyer: 'baltimore-ohio', target: 'central-ohio', text: 'The Baltimore and Ohio takes the Central Ohio on a lease for ever. Its trains will run from the Ohio bridge at Wheeling to Columbus.' },
  fromFever('jmi'),
  { key: 'crip', year: 1866, month: 7, buyer: 'rock-island', target: 'mississippi-missouri', rename: 'Chicago, Rock Island and Pacific Railroad', text: 'Consolidation. The Rock Island buys the Mississippi and Missouri at foreclosure and joins it to its own line as the Chicago, Rock Island and Pacific, from Chicago across Iowa toward Council Bluffs.' },
  fromFever('icl'),
  fromFever('panhandle'),
  { key: 'panhandle-si', year: 1868, month: 2, buyer: 'columbus-piqua', target: 'steubenville-indiana', text: 'The Steubenville and Indiana goes into the Pan Handle road with the rest, the Pennsylvania\'s line from Pittsburgh to Columbus.' },
  { key: 'bee-line', year: 1868, month: 5, buyer: 'ccc', target: 'bellefontaine', rename: 'Cleveland, Columbus, Cincinnati and Indianapolis Railway', text: 'Consolidation. The Cleveland, Columbus and Cincinnati and the Bellefontaine line are joined as one company, the Bee Line, from Cleveland to Indianapolis, with Cleveland men in charge of all of it.' },
  { key: 'lake-shore', year: 1868, month: 6, buyer: 'cpa', target: 'cleveland-toledo', rename: 'Lake Shore Railway', text: 'Consolidation. The Cleveland, Painesville and Ashtabula takes in the Cleveland and Toledo, and the two are the Lake Shore Railway, from Erie to Toledo.' },
  { key: 'lake-shore-2', year: 1869, month: 6, buyer: 'cpa', target: 'buffalo-state-line', text: 'The Buffalo and Erie goes into the Lake Shore, which runs from Buffalo to Toledo.' },
  fromFever('pfwc-lease', { buyer: 'ohio-pennsylvania' }),
  { key: 'lsms', year: 1869, month: 8, buyer: 'michigan-southern', target: 'cpa', rename: 'Lake Shore and Michigan Southern Railway', text: 'Consolidation. LeGrand Lockwood joins the Lake Shore and the Michigan Southern as the Lake Shore and Michigan Southern, from Buffalo by the lake to Toledo and Chicago.' },
  fromFever('lnac-name'),
  { key: 'bo-sm', year: 1869, month: 11, buyer: 'baltimore-ohio', target: 'mansfield-sandusky', text: 'The Baltimore and Ohio leases the Sandusky, Mansfield and Newark, and has its own way from the Ohio to the lake.' },
  fromFever('lsms-vanderbilt'),
  { key: 'pr-lm', year: 1869, month: 12, buyer: 'little-miami', lessee: 'thomson', text: 'The Pennsylvania takes the Little Miami, with the Columbus and Xenia, on a lease of ninety-nine years, its own way into Cincinnati.' },
  { key: 'pr-cp', year: 1871, month: 12, buyer: 'cleveland-pittsburgh', lessee: 'thomson', text: 'The Pennsylvania leases the Cleveland and Pittsburgh for nine hundred and ninety-nine years, and has the coal road to the lake.' },
];

PACKS[GATEWAY] = {
  foundings: FOUNDED,
  revivals: REVIVED,
  unions: JOINED,
  home: ['Indiana', 'Ohio', 'Illinois', 'Michigan', 'Wisconsin', 'Iowa'],
  grand: [
    'chicago', 'st-louis', 'cincinnati', 'toledo', 'cleveland', 'pittsburgh', 'milwaukee', 'louisville', 'detroit', 'buffalo', 'indianapolis', 'columbus-oh',
    'fort-wayne', 'lafayette', 'terre-haute', 'dayton', 'springfield', 'peoria', 'rock-island', 'davenport', 'dubuque', 'burlington', 'galena', 'alton', 'cairo', 'michigan-city', 'quincy',
  ],
  // The trunk lines and the great western systems are not swallowed by chance: their fates are history's, or yours.
  kept: [
    'ny-central', 'erie', 'pennsylvania', 'baltimore-ohio', 'michigan-central', 'michigan-southern', 'illinois-central', 'rock-island', 'cbq', 'galena-chicago',
    'chicago-north-western', 'chicago-alton', 'ohio-pennsylvania', 'ccc', 'little-miami', 'ohio-mississippi', 'toledo-wabash', 'milwaukee-prairie', 'burlington-missouri',
  ],
  // Railroad Fever's prices, carried on to 1874.
  prices: [...PRICES, [1871, 0.73], [1873, 0.72], [1874, 0.68]],
};

/** The Gateway's history, for tests. */
export const GATEWAY_HISTORY = { foundings: FOUNDED, revivals: REVIVED, unions: JOINED };
