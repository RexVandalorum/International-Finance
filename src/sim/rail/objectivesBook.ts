import { WORLD_AIMS } from './worldMaps/barons';
// What the men of history were after, map by map, and what they would have
// settled for. The first of a man's two objectives counts for more than the
// second. Anyone who is not in here has his read off his aims
// (objectives.ts).

export type ObjectiveKind = 'through' | 'roads' | 'build' | 'dividends' | 'fortune' | 'keep';

export interface Objective {
  kind: ObjectiveKind;
  /** A few words, as the papers would put it. */
  label: string;
  /** Through: the two cities he means to join on his own rails. */
  from?: string;
  to?: string;
  /** Roads: the lines he wants under his control. Keep: the one line he must hold. */
  roads?: string[];
  /** Dividends: the yearly dividend on par he means his lines to pay, as a share. Fortune: the sum he means to be worth. */
  target?: number;
  /** Why he wants a road on this list, as the papers give it when he goes after one. */
  why?: string;
}

type Book = Record<string, Record<string, Objective[]>>;

// Men of the old West, the same on both of its maps, and Drew wherever the Erie runs.
const LANIER: Objective[] = [
  { kind: 'fortune', label: 'Indiana railroad bonds sold in Wall Street', target: 3_000_000 },
  { kind: 'roads', label: 'A part in every Indiana road that pays', roads: ['madison-indianapolis', 'jeffersonville', 'terre-haute-richmond', 'indiana-central'], why: 'He has lent on it, and knows what it can pay.' },
];
const MERRILL: Objective[] = [
  { kind: 'build', label: 'The Madison road to Indianapolis' },
  { kind: 'dividends', label: 'Something for the people who subscribed', target: 0.06 },
];
const BROUGH: Objective[] = [
  { kind: 'dividends', label: 'Ten percent while the monopoly lasts', target: 0.1 },
  { kind: 'roads', label: 'A line to the East before the Madison road fails', roads: ['bellefontaine', 'indiana-central', 'jeffersonville'], why: 'It goes where the trade is going, and the Madison road does not.' },
];
const ROSE: Objective[] = [
  { kind: 'dividends', label: 'Ten percent, honestly earned', target: 0.1 },
  { kind: 'build', label: 'Terre Haute to the Illinois prairie' },
];
const BROOKS: Objective[] = [
  { kind: 'through', label: 'The New Albany road to Lake Michigan', from: 'new-albany', to: 'michigan-city' },
  { kind: 'fortune', label: 'Money enough to finish what he has begun', target: 1_000_000 },
];
const SMITH: Objective[] = [
  { kind: 'keep', label: 'The road he sold to the farmers', roads: ['bellefontaine'], why: 'He sold its stock to half the farmers along it.' },
  { kind: 'dividends', label: 'A dividend for the farmers who subscribed', target: 0.06 },
];
const LITCHFIELD: Objective[] = [
  { kind: 'through', label: 'The Michigan Southern to Chicago first', from: 'toledo', to: 'chicago' },
  { kind: 'build', label: 'Track laid ahead of the Michigan Central' },
];
const GARRETT: Objective[] = [
  { kind: 'roads', label: 'The B&O\'s road to St. Louis', roads: ['ohio-mississippi'], why: 'It is the B&O\'s way to St. Louis.' },
  { kind: 'roads', label: 'Cincinnati kept from the Pennsylvania', roads: ['cincinnati-hamilton-dayton'], why: 'He will not see the Pennsylvania have it.' },
];
const VANDERBILT: Objective[] = [
  { kind: 'through', label: 'The Central\'s western end, Toledo to Chicago', from: 'toledo', to: 'chicago' },
  { kind: 'roads', label: 'The other road to Chicago as well', roads: ['michigan-central'], why: 'It is the other road to Chicago, and he does not care for there being another.' },
];
const DREW: Objective[] = [
  { kind: 'fortune', label: 'Trade the Erie for his own account', target: 8_000_000 },
  { kind: 'roads', label: 'A hold on the Erie', roads: ['erie'], why: 'He does best when he knows what the Erie will do next.' },
];

/** What each of them set out for, by scenario and baron. */
export const WRITTEN: Book = {
  ...WORLD_AIMS,
  'trunk-lines-1865': {
    vanderbilt: [
      { kind: 'through', label: 'One road New York to Chicago', from: 'new-york', to: 'chicago' },
      { kind: 'roads', label: 'Gather the lake shore roads', roads: ['ny-central', 'buffalo-state-line', 'cpa', 'cleveland-toledo', 'michigan-southern'], why: 'It is one of the lake shore roads he means to have in one hand.' },
    ],
    richmond: [
      { kind: 'keep', label: 'Hold the Central together', roads: ['ny-central'], why: 'He has given his life to it and will not see it go.' },
      { kind: 'dividends', label: 'Keep the Central paying', target: 0.08 },
    ],
    drew: [
      { kind: 'fortune', label: 'Trade the Erie for his own account', target: 8_000_000 },
      { kind: 'keep', label: 'Keep his seat on the Erie', roads: ['erie'], why: 'He means to have his old seat back.' },
    ],
    thomson: [
      { kind: 'through', label: 'The Pennsylvania to Chicago', from: 'philadelphia', to: 'chicago' },
      { kind: 'through', label: 'The Pennsylvania to St. Louis', from: 'philadelphia', to: 'east-st-louis' },
    ],
    garrett: [
      { kind: 'through', label: 'The B&O to Chicago', from: 'baltimore', to: 'chicago' },
      { kind: 'build', label: 'Build the B&O\'s lines west' },
    ],
    lockwood: [
      { kind: 'keep', label: 'Carry the Michigan Southern on his loans', roads: ['michigan-southern'], why: 'His loans stand on it.' },
      { kind: 'dividends', label: 'Dividends enough to pay his interest', target: 0.08 },
    ],
    forbes: [
      { kind: 'dividends', label: 'Steady dividends for Boston', target: 0.08 },
      { kind: 'build', label: 'The Michigan Central to Toledo' },
    ],
    gould: [
      { kind: 'roads', label: 'An empire built on the Erie', roads: ['erie', 'ohio-mississippi', 'cleveland-toledo'], why: 'He means to build an empire on the Erie.' },
      { kind: 'fortune', label: 'A fortune of twenty millions', target: 20_000_000 },
    ],
    fisk: [
      { kind: 'fortune', label: 'Money, and plenty of it to spend', target: 5_000_000 },
    ],
    scott: [
      { kind: 'through', label: 'The Pennsylvania to St. Louis', from: 'philadelphia', to: 'east-st-louis' },
      { kind: 'roads', label: 'Lease the western connections', roads: ['fort-wayne', 'cleveland-pittsburgh', 'columbus-indianapolis'], why: 'It is one of the western connections the Pennsylvania must have.' },
    ],
    'wh-vanderbilt': [
      { kind: 'keep', label: 'Hold his father\'s empire together', roads: ['ny-central'], why: 'He cannot hold his father\'s lines together without it.' },
      { kind: 'dividends', label: 'Eight percent on the Central', target: 0.08 },
    ],
  },
  'railway-mania-1844': {
    hudson: [
      { kind: 'through', label: 'His own rails from York to the Tweed', from: 'york', to: 'berwick' },
      { kind: 'roads', label: 'Every line that could pass York by', roads: ['great-north-england', 'birmingham-gloucester', 'bristol-gloucester', 'hull-selby', 'brandling', 'eastern-counties'], why: 'It could carry traffic round York, and he means it all to go through York.' },
    ],
    glyn: [
      { kind: 'through', label: 'One company from London to Liverpool', from: 'london', to: 'liverpool' },
      { kind: 'dividends', label: 'Ten percent on the London and Birmingham', target: 0.1 },
    ],
    moss: [
      { kind: 'keep', label: 'Keep the Grand Junction for Liverpool', roads: ['grand-junction'], why: 'Liverpool money built it, and he means Liverpool to have it back.' },
      { kind: 'roads', label: 'The North West ruled from Liverpool', roads: ['liverpool-manchester', 'north-union', 'lancaster-preston'], why: 'It is one of the lines of the North West that he wants ruled from Liverpool.' },
    ],
    russell: [
      { kind: 'build', label: 'The broad gauge into Wales, the West and the Midlands' },
      { kind: 'roads', label: 'The broad gauge from Bristol to the Severn', roads: ['bristol-gloucester', 'bristol-exeter'], why: 'The broad gauge has to be laid there before the narrow gauge is.' },
    ],
    chaplin: [
      { kind: 'build', label: 'The South Western to Salisbury and the sea' },
      { kind: 'dividends', label: 'A dividend the coaches never paid', target: 0.08 },
    ],
    pease: [
      { kind: 'dividends', label: 'A fair rate on coal and a steady dividend', target: 0.1 },
      { kind: 'keep', label: 'Keep the first railway in the family', roads: ['stockton-darlington'], why: 'His father built it.' },
    ],
    peto: [
      { kind: 'build', label: 'Norfolk and Suffolk joined to London' },
      { kind: 'fortune', label: 'A fortune in contracts', target: 2_000_000 },
    ],
    denison: [
      { kind: 'fortune', label: 'Money enough for a straight line from London to York', target: 1_000_000 },
    ],
  },
  'railway-interest-1848': {
    hudson: [
      { kind: 'dividends', label: 'Keep the dividends up until the good times come back', target: 0.07 },
      { kind: 'keep', label: 'Keep his chair at York', roads: ['york-north-midland'], why: 'York made him, and he means to have it back.' },
    ],
    ellis: [
      { kind: 'dividends', label: 'A dividend that has been earned', target: 0.05 },
      { kind: 'roads', label: 'The Midland\'s neighbors, before Euston has them', roads: ['north-western-little', 'north-staffordshire'], why: 'It meets the Midland, and he would sooner have it than let Euston have it.' },
    ],
    allport: [
      { kind: 'build', label: 'The Midland\'s own rails to London, Manchester and Carlisle' },
      { kind: 'dividends', label: 'Six percent all the while', target: 0.06 },
    ],
    thompson: [
      { kind: 'roads', label: 'The Midland\'s trains to the Clyde', roads: ['glasgow-ayr'], why: 'It would take the Midland\'s trains on from Carlisle to the Clyde.' },
      { kind: 'dividends', label: 'A dividend from the Settle line', target: 0.055 },
    ],
    paget: [
      { kind: 'dividends', label: 'Coal moving and dividends steady', target: 0.06 },
      { kind: 'roads', label: 'The Midland to the docks below London', roads: ['london-tilbury'], why: 'It would bring the Midland to the docks below London.' },
    ],
    huish: [
      { kind: 'through', label: 'London to Carlisle in one company', from: 'london', to: 'carlisle' },
      { kind: 'roads', label: 'The North West under Euston', roads: ['chester-holyhead', 'birkenhead-lancashire', 'shrewsbury-birmingham', 'shrewsbury-chester'], why: 'He means it to take its orders from Euston.' },
    ],
    moon: [
      { kind: 'dividends', label: 'Its share of everything, at the lowest cost', target: 0.065 },
      { kind: 'roads', label: 'Every small company in the North Western\'s country', roads: ['lancaster-carlisle', 'chester-holyhead', 'st-helens', 'whitehaven-junction'], why: 'It lies in the North Western\'s country, and he wants it in the North Western\'s accounts.' },
    ],
    stalbridge: [
      { kind: 'dividends', label: 'Six and a half percent, and no quarrels', target: 0.065 },
      { kind: 'roads', label: 'An arrangement with the neighbors', roads: ['lancashire-yorkshire', 'north-staffordshire'], why: 'He would sooner have it in the company than have words with it.' },
    ],
    claughton: [
      { kind: 'roads', label: 'The North Western and the Lancashire and Yorkshire as one', roads: ['lancashire-yorkshire'], why: 'He means the two companies to be run as one.' },
      { kind: 'dividends', label: 'Six and a half percent', target: 0.065 },
    ],
    russell: [
      { kind: 'build', label: 'The broad gauge to Birmingham' },
      { kind: 'roads', label: 'The broad gauge on to the Mersey', roads: ['shrewsbury-birmingham', 'shrewsbury-chester', 'birkenhead-lancashire', 'south-wales'], why: 'It lies on the broad gauge\'s way to the sea.' },
    ],
    gooch: [
      { kind: 'dividends', label: 'The debts paid off, and then a dividend', target: 0.06 },
      { kind: 'roads', label: 'The West brought under Paddington', roads: ['bristol-exeter', 'south-devon', 'cornwall', 'south-wales'], why: 'It is part of the West, and he means the West to be run from Paddington.' },
    ],
    saunders: [
      { kind: 'dividends', label: 'Six percent, handed on in good order', target: 0.06 },
      { kind: 'roads', label: 'The end of the line in Cornwall', roads: ['cornwall'], why: 'It is the end of his road to the West.' },
    ],
    cawdor: [
      { kind: 'build', label: 'The bends taken out of the Great Way Round' },
      { kind: 'dividends', label: 'A dividend that survives the cutoffs', target: 0.055 },
    ],
    baldwin: [
      { kind: 'build', label: 'Lord Cawdor\'s cutoffs finished' },
      { kind: 'dividends', label: 'A dividend that survives the cutoffs', target: 0.055 },
    ],
    churchill: [
      { kind: 'roads', label: 'The Welsh coal lines', roads: ['taff-vale', 'barry', 'cambrian'], why: 'He thinks that the Welsh lines belong with the Great Western.' },
      { kind: 'build', label: 'The short way to Birmingham' },
    ],
    denison: [
      { kind: 'build', label: 'A straight line from London to York' },
      { kind: 'keep', label: 'The Great Northern in nobody\'s pocket', roads: ['great-northern'], why: 'He did not build it for another man to run.' },
    ],
    packe: [
      { kind: 'build', label: 'The Great Northern through Lincolnshire' },
      { kind: 'dividends', label: 'Six and a half percent', target: 0.065 },
    ],
    colville: [
      { kind: 'build', label: 'Branches into the Midland\'s coal' },
      { kind: 'dividends', label: 'Five percent, with the East Coast to keep up', target: 0.05 },
    ],
    allerton: [
      { kind: 'roads', label: 'The Great Central and the Great Northern in one company', roads: ['manchester-sheffield'], why: 'Two companies are fighting there for what would keep one.' },
      { kind: 'dividends', label: 'Something to show for it all', target: 0.045 },
    ],
    chaplin: [
      { kind: 'build', label: 'The South Western to Portsmouth and Salisbury' },
      { kind: 'dividends', label: 'Five percent', target: 0.05 },
    ],
    mangles: [
      { kind: 'build', label: 'A line of his own to Exeter and Plymouth' },
      { kind: 'roads', label: 'The country behind Exeter', roads: ['north-devon', 'somerset-dorset'], why: 'It would let the South Western into country the Great Western thinks its own.' },
    ],
    dutton: [
      { kind: 'dividends', label: 'Five and a half percent from the seaside and the Army', target: 0.055 },
      { kind: 'build', label: 'Rails to Bournemouth' },
    ],
    scotter: [
      { kind: 'dividends', label: 'Six percent, and docks to earn it', target: 0.06 },
      { kind: 'keep', label: 'The South Western in its own hands', roads: ['south-western'], why: 'He began in it as a clerk.' },
    ],
    pease: [
      { kind: 'dividends', label: 'A fair rate on coal and a steady dividend', target: 0.08 },
      { kind: 'build', label: 'Rails over the fells to the western iron' },
    ],
    leeman: [
      { kind: 'roads', label: 'One company from the Humber to the Tweed', roads: ['leeds-thirsk', 'stockton-darlington', 'newcastle-carlisle', 'stockton-hartlepool'], why: 'It lies between the Humber and the Tweed, and he means that to be one company.' },
      { kind: 'dividends', label: 'Seven percent on open books', target: 0.07 },
    ],
    dale: [
      { kind: 'dividends', label: 'Six and a half percent, and no strikes', target: 0.065 },
      { kind: 'roads', label: 'The North East to itself', roads: ['hull-barnsley'], why: 'It is the one railway in the North East that is not the North Eastern\'s.' },
    ],
    peto: [
      { kind: 'build', label: 'Railways for anybody who wants one' },
      { kind: 'fortune', label: 'A fortune in contractors\' lines', target: 3_000_000 },
    ],
    brassey: [
      { kind: 'fortune', label: 'Other men\'s railways, finished at a profit', target: 3_000_000 },
      { kind: 'build', label: 'Shrewsbury to Hereford' },
    ],
    laing: [
      { kind: 'dividends', label: 'The Brighton paying again', target: 0.06 },
      { kind: 'build', label: 'The triangle between London, Hastings and Portsmouth' },
    ],
    watkin: [
      { kind: 'build', label: 'His own rails to London' },
      { kind: 'roads', label: 'Manchester to Paris under one hand', roads: ['south-yorkshire', 'cheshire-lines', 'metropolitan', 'london-chatham', 'hull-barnsley'], why: 'It is a piece of his railway from Manchester to Paris.' },
    ],
    henderson: [
      { kind: 'build', label: 'The last main line to London' },
      { kind: 'roads', label: 'Traffic for the docks at Immingham', roads: ['hull-barnsley', 'cheshire-lines', 'south-yorkshire'], why: 'It would feed the docks he means to have on the Humber.' },
    ],
    forbes: [
      { kind: 'roads', label: 'One railway for Kent', roads: ['south-eastern'], why: 'Two companies are starving there on what would feed one.' },
      { kind: 'build', label: 'Every town in Kent that the South Eastern has' },
    ],
    yerkes: [
      { kind: 'roads', label: 'Every railway under London', roads: ['district', 'metropolitan', 'central-london', 'city-south-london'], why: 'He wants every railway under London lit from one power station.' },
      { kind: 'fortune', label: 'A second fortune, in pounds', target: 6_000_000 },
    ],
    speyer: [
      { kind: 'roads', label: 'The tubes in one company', roads: ['central-london', 'city-south-london', 'metropolitan'], why: 'It would bring another line into the Underground.' },
      { kind: 'dividends', label: 'A dividend from the Underground', target: 0.04 },
    ],
    hodgson: [
      { kind: 'build', label: 'The Waverley line to Carlisle' },
      { kind: 'roads', label: 'A North British as large as the Caledonian', roads: ['edinburgh-northern', 'edinburgh-glasgow', 'dundee-perth', 'scottish-central'], why: 'With it the North British would be the larger of the two.' },
    ],
    stirling: [
      { kind: 'dividends', label: 'What is owed paid, and then a dividend', target: 0.05 },
      { kind: 'build', label: 'The line north to Montrose' },
    ],
    tweeddale: [
      { kind: 'roads', label: 'The West Highlands before the Caledonian', roads: ['west-highland'], why: 'He wants the West Highlands before the Caledonian thinks of them.' },
      { kind: 'dividends', label: 'Four and a half percent, after the bridges', target: 0.045 },
    ],
    sutherland: [
      { kind: 'build', label: 'A railway to the top of Scotland' },
      { kind: 'roads', label: 'One company for the North of Scotland', roads: ['great-north-scotland'], why: 'The North has not trade enough for two companies.' },
    ],
    davies: [
      { kind: 'build', label: 'The Rhondda\'s coal to Barry' },
      { kind: 'dividends', label: 'Ten percent on the Barry', target: 0.1 },
    ],
  },
  'ny-central-1853': {
    corning: [
      { kind: 'through', label: 'One company from Albany to Buffalo', from: 'albany', to: 'buffalo' },
      { kind: 'dividends', label: 'Eight percent on the Central', target: 0.08 },
    ],
    richmond: [
      { kind: 'roads', label: 'The lake trade at Buffalo', roads: ['buffalo-state-line', 'buffalo-niagara', 'lockport-niagara'], why: 'It brings freight to Buffalo, where he wants it.' },
      { kind: 'dividends', label: 'Eight percent on the Central', target: 0.08 },
    ],
    sage: [
      { kind: 'fortune', label: 'Money out at a high rate', target: 3_000_000 },
      { kind: 'roads', label: 'The roads that meet at Troy', roads: ['troy-greenbush', 'rensselaer-saratoga'], why: 'It runs into Troy, and he knows what Troy would take for it.' },
    ],
    ramsdell: [
      { kind: 'build', label: 'The broad gauge into Buffalo' },
      { kind: 'roads', label: 'The Erie\'s way to the lake', roads: ['buffalo-nyc', 'erie-northeast'], why: 'It is the Erie\'s way to the lake.' },
    ],
    schuyler: [
      { kind: 'fortune', label: 'Money enough to be easy in his mind', target: 2_000_000 },
      { kind: 'keep', label: 'Keep his office at the New Haven', roads: ['new-haven'], why: 'He has reasons of his own for wanting it back.' },
    ],
    drew: DREW,
    vanderbilt: [
      { kind: 'through', label: 'One road New York to Buffalo', from: 'new-york', to: 'buffalo' },
      { kind: 'roads', label: 'Both roads into New York', roads: ['harlem', 'hudson-river'], why: 'It is one of the two roads from Albany into New York, and he wants both.' },
    ],
    gould: [
      { kind: 'roads', label: 'An empire built on the Erie', roads: ['erie', 'buffalo-nyc'], why: 'He means to build an empire on the Erie.' },
      { kind: 'fortune', label: 'A fortune of ten millions', target: 10_000_000 },
    ],
  },
  'pacific-race-1864': {
    durant: [
      { kind: 'build', label: 'Track to the West, paid for by the mile' },
      { kind: 'fortune', label: 'What the construction company clears', target: 10_000_000 },
    ],
    ames: [
      { kind: 'build', label: 'The Union Pacific finished' },
      { kind: 'dividends', label: 'Something back for what it cost', target: 0.06 },
    ],
    dillon: [
      { kind: 'dividends', label: 'A dividend from the Union Pacific', target: 0.06 },
      { kind: 'keep', label: 'Keep the Union Pacific', roads: ['union-pacific'], why: 'He was there when the last rail was laid.' },
    ],
    gould: [
      { kind: 'roads', label: 'The beaten roads of the West', roads: ['union-pacific', 'kansas-pacific', 'central-branch', 'pacific-of-missouri'], why: 'He can have it cheap, and make the others pay him for it.' },
      { kind: 'fortune', label: 'A fortune of twenty-five millions', target: 25_000_000 },
    ],
    huntington: [
      { kind: 'build', label: 'The Central Pacific over the Sierra and across the desert' },
      { kind: 'roads', label: 'Every railroad in California', roads: ['sacramento-valley', 'sf-san-jose'], why: 'He means to own every railroad in California.' },
    ],
    ogden: [
      { kind: 'through', label: 'First from Chicago to the Union Pacific', from: 'chicago', to: 'council-bluffs' },
      { kind: 'roads', label: 'The roads north and west of Chicago', roads: ['chicago-milwaukee', 'dubuque-sioux-city'], why: 'It belongs with the roads he is gathering north and west of Chicago.' },
    ],
    blair: [
      { kind: 'build', label: 'First across Iowa' },
      { kind: 'fortune', label: 'A town site at every station', target: 10_000_000 },
    ],
    tracy: [
      { kind: 'build', label: 'The Rock Island to Council Bluffs' },
      { kind: 'roads', label: 'Two of the three ways across Iowa', roads: ['chicago-north-western'], why: 'With it he would have two of the three ways across Iowa.' },
    ],
    forbes: [
      { kind: 'build', label: 'The Burlington up the Platte on its own track' },
      { kind: 'dividends', label: 'Ten percent for Boston', target: 0.1 },
    ],
    joy: [
      { kind: 'build', label: 'Kansas City, and a bridge over the Missouri' },
      { kind: 'dividends', label: 'Seven percent on the Hannibal road', target: 0.07 },
    ],
    mitchell: [
      { kind: 'build', label: 'Milwaukee to St. Paul by rail' },
      { kind: 'roads', label: 'The wheat on to Chicago', roads: ['chicago-milwaukee'], why: 'It would carry his wheat on to Chicago.' },
    ],
    hallett: [
      { kind: 'build', label: 'The Kansas branch out of Wyandotte' },
      { kind: 'fortune', label: 'The contractor\'s share', target: 2_000_000 },
    ],
    perry: [
      { kind: 'build', label: 'The Kansas Pacific to Denver' },
      { kind: 'keep', label: 'The Kansas road in St. Louis hands', roads: ['kansas-pacific'], why: 'St. Louis paid for it, and he means St. Louis to have it.' },
    ],
    pomeroy: [
      { kind: 'build', label: 'The hundred miles the government pays for' },
      { kind: 'fortune', label: 'Something for himself', target: 1_500_000 },
    ],
    holliday: [
      { kind: 'build', label: 'The Santa Fe down the old trail' },
      { kind: 'dividends', label: 'A dividend out of the land grant', target: 0.06 },
    ],
    cooke: [
      { kind: 'build', label: 'The Northern Pacific toward Puget Sound' },
      { kind: 'fortune', label: 'The greatest banking fortune in the country', target: 20_000_000 },
    ],
  },
  'indiana-1840': {
    lanier: LANIER,
    merrill: MERRILL,
    fletcher: [
      { kind: 'roads', label: 'The capital joined to the Wabash', roads: ['terre-haute-richmond', 'indiana-central'], why: 'It runs through the capital, and he means the capital to have a say in it.' },
      { kind: 'fortune', label: 'Land and money in Indianapolis', target: 1_000_000 },
    ],
    guthrie: [
      { kind: 'roads', label: 'Indiana\'s trade brought to Louisville', roads: ['jeffersonville', 'madison-indianapolis'], why: 'It would bring Indiana\'s trade down to Louisville.' },
      { kind: 'dividends', label: 'Eight percent', target: 0.08 },
    ],
    fowler: [
      { kind: 'roads', label: 'The Wabash grain north to the lake', roads: ['new-albany-salem'], why: 'It would carry his grain to the lake at Michigan City.' },
      { kind: 'fortune', label: 'Land on the Wabash, and what it grows', target: 2_000_000 },
    ],
    hartpence: [
      { kind: 'roads', label: 'The Lawrenceburg road to the capital', roads: ['lawrenceburg-indianapolis'], why: 'The state\'s bonus goes to whoever has it.' },
      { kind: 'fortune', label: 'Something for himself out of the bonus', target: 800_000 },
    ],
    brough: BROUGH,
    rose: ROSE,
    brooks: BROOKS,
    smith: SMITH,
    litchfield: LITCHFIELD,
    forbes: [
      { kind: 'through', label: 'The Michigan Central to Chicago', from: 'detroit', to: 'chicago' },
      { kind: 'roads', label: 'An Indiana charter to get there', roads: ['new-albany-salem'], why: 'Its charter would let him through Indiana to Chicago.' },
    ],
    thomson: [
      { kind: 'roads', label: 'The road from Pittsburgh to Chicago', roads: ['fort-wayne-chicago', 'ohio-indiana'], why: 'It is part of the road from Pittsburgh to Chicago.' },
      { kind: 'roads', label: 'The roads that meet at Indianapolis', roads: ['indiana-central', 'columbus-piqua', 'jeffersonville', 'madison-indianapolis', 'cincinnati-chicago'], why: 'It would send Indiana\'s trade to Pittsburgh.' },
    ],
    garrett: GARRETT,
    vanderbilt: VANDERBILT,
  },
  'gateway-1847': {
    corning: [
      { kind: 'through', label: 'Western grain to Buffalo by rail', from: 'toledo', to: 'buffalo' },
      { kind: 'dividends', label: 'Eight percent on the Central', target: 0.08 },
    ],
    forbes: [
      { kind: 'through', label: 'The Michigan Central to Chicago', from: 'detroit', to: 'chicago' },
      { kind: 'roads', label: 'The prairie roads to the Mississippi', roads: ['cbq', 'burlington-missouri'], why: 'It would feed the Michigan Central from the Mississippi.' },
    ],
    thomson: [
      { kind: 'through', label: 'The Pennsylvania to Chicago', from: 'pittsburgh', to: 'chicago' },
      { kind: 'roads', label: 'The western connections', roads: ['cleveland-pittsburgh', 'columbus-piqua', 'little-miami'], why: 'It is one of the western connections the Pennsylvania must have.' },
    ],
    ogden: [
      { kind: 'build', label: 'Chicago\'s first railroad west' },
      { kind: 'roads', label: 'Every road north and west of Chicago', roads: ['chicago-north-western', 'chicago-milwaukee', 'cedar-rapids-missouri'], why: 'It belongs with the roads he is gathering north and west of Chicago.' },
    ],
    lanier: LANIER,
    litchfield: LITCHFIELD,
    merrill: MERRILL,
    brough: BROUGH,
    rose: ROSE,
    brooks: BROOKS,
    smith: SMITH,
    drew: DREW,
    garrett: GARRETT,
    vanderbilt: VANDERBILT,
    gould: [
      { kind: 'roads', label: 'The Erie\'s own way to Chicago', roads: ['atlantic-great-western', 'erie'], why: 'It would carry the Erie\'s traffic west.' },
      { kind: 'fortune', label: 'A fortune of ten millions', target: 10_000_000 },
    ],
  },
  'south-1865': {
    mahone: [
      { kind: 'through', label: 'Norfolk to Bristol under one hand', from: 'norfolk', to: 'bristol' },
      { kind: 'keep', label: 'The road he built through the swamp', roads: ['norfolk-petersburg'], why: 'He laid it through the Dismal Swamp himself.' },
    ],
    guthrie: [
      { kind: 'roads', label: 'Every road from Nashville to the Gulf', roads: ['nashville-decatur', 'south-north-alabama', 'alabama-florida'], why: 'It lies on his way to the Gulf.' },
      { kind: 'dividends', label: 'Seven percent on the Louisville and Nashville', target: 0.07 },
    ],
    kimball: [
      { kind: 'build', label: 'Brunswick to Albany on the state\'s bonds' },
      { kind: 'fortune', label: 'Money while the state will sign', target: 3_000_000 },
    ],
    swepson: [
      { kind: 'fortune', label: 'Money while there are bonds to sell', target: 2_000_000 },
      { kind: 'build', label: 'The Western North Carolina over the mountains' },
    ],
    littlefield: [
      { kind: 'roads', label: 'The Florida roads, paid for in bonds', roads: ['pensacola-georgia', 'florida-atlantic-gulf'], why: 'He means to pay for it with the state\'s bonds.' },
      { kind: 'fortune', label: 'Money while the legislatures sit', target: 2_000_000 },
    ],
    stanton: [
      { kind: 'build', label: 'Chattanooga to Meridian through the mineral country' },
      { kind: 'fortune', label: 'A fortune on the state\'s credit', target: 3_000_000 },
    ],
    sloss: [
      { kind: 'build', label: 'Rails through Jones Valley to the iron' },
      { kind: 'fortune', label: 'An iron fortune in Birmingham', target: 2_500_000 },
    ],
    huntington: [
      { kind: 'build', label: 'Tidewater to the Ohio' },
      { kind: 'through', label: 'Newport News to the Mississippi', from: 'newport-news', to: 'memphis' },
    ],
    'joe-brown': [
      { kind: 'keep', label: 'The lease of the state road', roads: ['western-atlantic'], why: 'No other road in Georgia has paid him so well.' },
      { kind: 'dividends', label: 'Eight percent', target: 0.08 },
    ],
    thomson: [
      { kind: 'through', label: 'Washington to Atlanta for the Pennsylvania\'s friends', from: 'washington', to: 'atlanta' },
    ],
    scott: [
      { kind: 'build', label: 'The Texas and Pacific on the government\'s credit' },
      { kind: 'through', label: 'Washington to Atlanta for the Pennsylvania\'s friends', from: 'washington', to: 'atlanta' },
    ],
    plant: [
      { kind: 'build', label: 'Rails and hotels down to Tampa' },
      { kind: 'roads', label: 'The Florida roads', roads: ['florida-atlantic-gulf', 'florida-rr'], why: 'It would carry guests to his hotels.' },
    ],
    'milton-smith': [
      { kind: 'roads', label: 'Master of every road to the Gulf', roads: ['nashville-chattanooga', 'south-north-alabama', 'alabama-florida', 'pensacola-georgia'], why: 'It is in what he calls the L&N\'s country, and he allows nobody else there.' },
      { kind: 'dividends', label: 'Six percent on the Louisville and Nashville', target: 0.06 },
    ],
    flagler: [
      { kind: 'build', label: 'A railroad to his hotels' },
      { kind: 'keep', label: 'The road to St. Augustine', roads: ['jacksonville-st-augustine'], why: 'His hotels are at the end of it.' },
    ],
    inman: [
      { kind: 'roads', label: 'The largest system in the South', roads: ['richmond-danville', 'east-tennessee-georgia', 'central-georgia'], why: 'A larger system can borrow more.' },
      { kind: 'fortune', label: 'A cotton fortune made twice over', target: 5_000_000 },
    ],
    morgan: [
      { kind: 'roads', label: 'One Southern Railway out of the wreckage', roads: ['richmond-danville', 'east-tennessee-georgia', 'east-tennessee-virginia', 'central-georgia', 'charlotte-sc', 'georgia-rr'], why: 'He means there to be one Southern Railway, with one set of books.' },
      { kind: 'dividends', label: 'Five percent on sound capital', target: 0.05 },
    ],
  },
  'germany-1844': {
    hansemann: [
      { kind: 'through', label: 'One railroad from the Rhine to Berlin', from: 'cologne', to: 'berlin' },
      { kind: 'build', label: 'The Cologne-Minden\'s branches in the Ruhr and Westphalia' },
    ],
    mevissen: [
      { kind: 'roads', label: 'Both banks of the Rhine', roads: ['bonn-cologne', 'dusseldorf-elberfeld', 'taunus', 'palatine-ludwigs'], why: 'It runs beside the Rhine, and he wants both banks.' },
      { kind: 'build', label: 'The Rhenish to Holland and the Moselle' },
    ],
    harkort: [
      { kind: 'build', label: 'A railroad to every pit and forge in the Mark' },
      { kind: 'roads', label: 'The valley\'s way down to the Rhine', roads: ['dusseldorf-elberfeld'], why: 'It is the valley\'s way down to the Rhine.' },
    ],
    borsig: [
      { kind: 'fortune', label: 'An engine works that outbuilds the English', target: 3_000_000 },
      { kind: 'roads', label: 'Roads that buy their engines from him', roads: ['berlin-stettin', 'berlin-anhalt', 'upper-silesian', 'berlin-potsdam'], why: 'A road he has a say in will buy its engines from him.' },
    ],
    krupp: [
      { kind: 'fortune', label: 'A works with no partners and no debts', target: 20_000_000 },
      { kind: 'roads', label: 'The roads that carry his coal and steel', roads: ['bergisch-markisch', 'cologne-minden', 'dusseldorf-elberfeld'], why: 'It carries his coal in and his steel out.' },
    ],
    bleichroder: [
      { kind: 'fortune', label: 'A fortune nobody can put a figure to', target: 20_000_000 },
      { kind: 'roads', label: 'Shares in roads the state may want', roads: ['berlin-anhalt', 'cologne-minden', 'thuringian', 'upper-silesian', 'berlin-hamburg'], why: 'He has heard something about it that is not in the papers.' },
    ],
    strousberg: [
      { kind: 'build', label: 'Everything at once' },
      { kind: 'fortune', label: 'A palace in the Wilhelmstrasse, and the money to keep it', target: 15_000_000 },
    ],
    adolph: [
      { kind: 'roads', label: 'Roads whose owners are short of money', roads: ['bergisch-markisch', 'rhenish', 'magdeburg-halberstadt'], why: 'He thinks that its owners are short of money, and will take an offer.' },
      { kind: 'dividends', label: 'Seven percent', target: 0.07 },
    ],
    kirdorf: [
      { kind: 'roads', label: 'The coal roads in hands that keep to a rate', roads: ['cologne-minden', 'bergisch-markisch', 'rhenish'], why: 'It carries the Ruhr\'s coal, and he wants one rate for coal.' },
      { kind: 'dividends', label: 'Six percent', target: 0.06 },
    ],
    thyssen: [
      { kind: 'fortune', label: 'Every step from the pit to the rail', target: 120_000_000 },
      { kind: 'roads', label: 'The railroad between the pit and the mill', roads: ['rhenish', 'bergisch-markisch', 'cologne-minden'], why: 'It lies between his pits and his mills.' },
    ],
    siemens: [
      { kind: 'fortune', label: 'The largest bank in Berlin', target: 200_000_000 },
      { kind: 'roads', label: 'Roads that lead to a port or a frontier', roads: ['berlin-hamburg', 'berlin-anhalt', 'upper-silesian'], why: 'German goods leave the country by it.' },
    ],
    gwinner: [
      { kind: 'dividends', label: 'Quiet dividends at home', target: 0.06 },
      { kind: 'fortune', label: 'Money for the road to Baghdad', target: 80_000_000 },
    ],
    stinnes: [
      { kind: 'fortune', label: 'Whatever is cheap', target: 200_000_000 },
      { kind: 'roads', label: 'The Ruhr\'s roads, if they can be had cheap', roads: ['bergisch-markisch', 'cologne-minden', 'rhenish'], why: 'It is cheap, and he will find out afterward what it is good for.' },
    ],
    furstenberg: [
      { kind: 'fortune', label: 'Good company and a good profit', target: 100_000_000 },
      { kind: 'roads', label: 'Railroads run by men he likes', roads: ['berlin-stettin', 'breslau-freiburg', 'upper-silesian'], why: 'He likes the men who run it.' },
    ],
  },
  'japan-1881': {
    shibusawa: [
      { kind: 'roads', label: 'A company with shareholders for every railroad', roads: ['jp-nippon', 'jp-ryomo', 'jp-kansai'], why: 'He asked half its shareholders to put their money in.' },
      { kind: 'dividends', label: 'Eight percent for the people he persuaded', target: 0.08 },
    ],
    iwasaki: [
      { kind: 'fortune', label: 'The coast, the coal and the harbors', target: 6_000_000 },
      { kind: 'roads', label: 'No carrier in the country but Mitsubishi', roads: ['jp-nippon'], why: 'He does not like a carrier in the country that is not his.' },
    ],
    yanosuke: [
      { kind: 'roads', label: 'The roads that carry Mitsubishi\'s coal', roads: ['jp-chikuho', 'jp-kyushu', 'jp-sanyo'], why: 'Mitsubishi\'s coal goes by it, or could.' },
      { kind: 'dividends', label: 'Eight percent', target: 0.08 },
    ],
    yasuda: [
      { kind: 'fortune', label: 'Whatever other men have borrowed on', target: 10_000_000 },
      { kind: 'roads', label: 'Roads that have borrowed too much', roads: ['jp-kobu', 'jp-ryomo', 'jp-mito-railway'], why: 'He has lent on its shares, and they may as well be his.' },
    ],
    fujita: [
      { kind: 'fortune', label: 'The contract, and the mine at the end of the line', target: 5_000_000 },
      { kind: 'roads', label: 'The roads out of Osaka', roads: ['jp-hankai', 'jp-osaka-railway', 'jp-sanyo'], why: 'Osaka\'s trade goes by it, and so will his copper.' },
    ],
    matsumoto: [
      { kind: 'roads', label: 'A railroad out of Osaka in every direction', roads: ['jp-osaka-railway', 'jp-hankai', 'jp-kansai', 'jp-nankai', 'jp-sanyo'], why: 'It runs out of Osaka, and he wants every road that does.' },
      { kind: 'dividends', label: 'Eight percent for the depositors of Osaka', target: 0.08 },
    ],
    amamiya: [
      { kind: 'roads', label: 'The Kobu, and the silk of Kai at the end of it', roads: ['jp-kobu', 'jp-ryomo', 'jp-horonai'], why: 'It goes where the silk comes from, and the shares have not risen yet.' },
      { kind: 'fortune', label: 'A fourth fortune, and this one to keep', target: 3_000_000 },
    ],
    imamura: [
      { kind: 'roads', label: 'Fewer companies, and larger ones', roads: ['jp-ryomo', 'jp-kansai', 'jp-kyushu', 'jp-nippon'], why: 'He would make one good company of it and its neighbors.' },
      { kind: 'dividends', label: 'Nine percent', target: 0.09 },
    ],
    nakamigawa: [
      { kind: 'build', label: 'A trunk line down the Inland Sea' },
      { kind: 'keep', label: 'The Sanyo built properly', roads: ['jp-sanyo'], why: 'Nobody else would build it properly.' },
    ],
    nezu: [
      { kind: 'roads', label: 'Roads that everybody else has given up on', roads: ['jp-tobu', 'jp-ryomo', 'jp-boso', 'jp-ganetsu', 'jp-kobu'], why: 'Everybody else has given up on it, and he has been over the line on foot.' },
      { kind: 'dividends', label: 'Nine percent, where there was none', target: 0.09 },
    ],
    sengoku: [
      { kind: 'roads', label: 'All of Kyushu under one timetable', roads: ['jp-kyushu', 'jp-chikuho', 'jp-hoshu'], why: 'It keeps a timetable of its own, and he means Kyushu to have one.' },
      { kind: 'dividends', label: 'Eight percent, and no more talk about it', target: 0.08 },
    ],
    koyata: [
      { kind: 'dividends', label: 'Good companies held for thirty years', target: 0.08 },
      { kind: 'fortune', label: 'Order in the family\'s accounts', target: 50_000_000 },
    ],
    kobayashi: [
      { kind: 'build', label: 'Rails to the houses he means to sell' },
      { kind: 'roads', label: 'Both ways from Osaka to Kobe', roads: ['jp-hanshin', 'jp-minoo'], why: 'It is one of the two ways from Osaka to Kobe that he wants.' },
    ],
    momosuke: [
      { kind: 'fortune', label: 'Falling water, and somebody to buy the current', target: 12_000_000 },
      { kind: 'roads', label: 'Railroads that would buy his current', roads: ['jp-aichi', 'jp-ina-electric', 'jp-keihin'], why: 'It would buy his current.' },
    ],
    tsutsumi: [
      { kind: 'roads', label: 'The hill, the hotel on it and the only road up', roads: ['jp-musashino', 'jp-tojo'], why: 'It goes past land that he has bought.' },
      { kind: 'fortune', label: 'Land, and more land', target: 10_000_000 },
    ],
    goto: [
      { kind: 'roads', label: 'Every line southwest out of Tokyo', roads: ['jp-meguro', 'jp-toyoko', 'jp-keihin', 'jp-odakyu', 'jp-keio'], why: 'It leaves Tokyo to the southwest, and he wants every line that does.' },
      { kind: 'dividends', label: 'Eight percent', target: 0.08 },
    ],
    ayukawa: [
      { kind: 'fortune', label: 'A factory at each end of the line', target: 60_000_000 },
      { kind: 'roads', label: 'Lines with room for a factory', roads: ['jp-keihin', 'jp-hyogo', 'jp-keisei'], why: 'There is room for a factory at each end of it.' },
    ],
  },
};

/** What they would have settled for, the best first, where what they wanted is out of reach for good (secondBest.ts). */
export const NEXT: Book = {
  'trunk-lines-1865': {
    vanderbilt: [
      { kind: 'through', label: 'One road New York to Buffalo', from: 'new-york', to: 'buffalo' },
      { kind: 'dividends', label: 'Eight percent on his roads', target: 0.08 },
    ],
    thomson: [
      { kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 },
    ],
    scott: [
      { kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 },
    ],
    garrett: [
      { kind: 'dividends', label: 'Ten percent for Baltimore', target: 0.1 },
    ],
  },
  'railway-mania-1844': {
    hudson: [
      { kind: 'dividends', label: 'Nine percent at York', target: 0.09 },
    ],
    moss: [
      { kind: 'dividends', label: 'Ten percent for Liverpool', target: 0.1 },
    ],
  },
  'railway-interest-1848': {
    huish: [
      { kind: 'dividends', label: 'Six percent at Euston', target: 0.06 },
    ],
    russell: [
      { kind: 'dividends', label: 'Five percent at Paddington', target: 0.05 },
    ],
    leeman: [
      { kind: 'dividends', label: 'Eight percent at York', target: 0.08 },
    ],
    watkin: [
      { kind: 'fortune', label: 'Money enough for the Channel tunnel', target: 3_000_000 },
    ],
  },
  'ny-central-1853': {
    vanderbilt: [
      { kind: 'through', label: 'One road New York to Albany', from: 'new-york', to: 'albany' },
      { kind: 'dividends', label: 'Eight percent on his roads', target: 0.08 },
    ],
    gould: [
      { kind: 'dividends', label: 'Something for the Erie\'s shareholders at last', target: 0.04 },
    ],
  },
  'pacific-race-1864': {
    ogden: [
      { kind: 'dividends', label: 'Eight percent on the North Western', target: 0.08 },
    ],
    huntington: [
      { kind: 'dividends', label: 'Eight percent on the Central Pacific', target: 0.08 },
    ],
  },
  'indiana-1840': {
    forbes: [
      { kind: 'dividends', label: 'Eight percent for Boston', target: 0.08 },
    ],
    thomson: [
      { kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 },
    ],
    garrett: [
      { kind: 'dividends', label: 'Ten percent for Baltimore', target: 0.1 },
    ],
    vanderbilt: [
      { kind: 'dividends', label: 'Eight percent on his roads', target: 0.08 },
    ],
    litchfield: [
      { kind: 'fortune', label: 'His money back, and something over', target: 3_000_000 },
    ],
    brooks: [
      { kind: 'dividends', label: 'A dividend, if there is to be no lake', target: 0.05 },
    ],
  },
  'gateway-1847': {
    forbes: [
      { kind: 'dividends', label: 'Eight percent for Boston', target: 0.08 },
    ],
    thomson: [
      { kind: 'dividends', label: 'Ten percent for Philadelphia', target: 0.1 },
    ],
    garrett: [
      { kind: 'dividends', label: 'Ten percent for Baltimore', target: 0.1 },
    ],
    vanderbilt: [
      { kind: 'dividends', label: 'Eight percent on his roads', target: 0.08 },
    ],
    litchfield: [
      { kind: 'fortune', label: 'His money back, and something over', target: 3_000_000 },
    ],
    brooks: [
      { kind: 'dividends', label: 'A dividend, if there is to be no lake', target: 0.05 },
    ],
  },
  'south-1865': {
    mahone: [
      { kind: 'through', label: 'Norfolk to Lynchburg under one hand', from: 'norfolk', to: 'lynchburg' },
    ],
    'milton-smith': [
      { kind: 'fortune', label: 'The strongest railroad in the South', target: 4_000_000 },
    ],
  },
  'germany-1844': {
    hansemann: [
      { kind: 'through', label: 'One railroad from the Rhine to the Weser', from: 'cologne', to: 'minden' },
    ],
    mevissen: [
      { kind: 'dividends', label: 'Seven percent for Cologne', target: 0.07 },
    ],
  },
  'japan-1881': {
    matsumoto: [
      { kind: 'fortune', label: 'A bank that can stand a panic', target: 3_000_000 },
    ],
  },
};
