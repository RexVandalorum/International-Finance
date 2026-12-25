import type { City, Freight } from '../types';
import { between } from './gatewayTowns';
import { MANIA_CENSUS } from './britishCensus';
import { TRAFFIC, listed } from './railwayMania1844';

// The towns of the Railway Interest: Great Britain from 1848 to 1914. They are
// the Mania's towns, grown to the size they were in 1848, and the ones the
// next sixty years made: the ports, pits and bathing places that had nothing
// to show in 1844, and Scotland beyond the Tay.
//
// Each carries its people, in thousands, for every census from 1841 to 1911.
// Where a borough swallowed its neighbors between two counts the figures
// follow the place the map means, so they rise more evenly than the printed
// tables do.

export const BRITISH_CENSUS_YEARS = [1841, 1851, 1861, 1871, 1881, 1891, 1901, 1911];

type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'farBank' | 'ships' | 'draws' | 'industry'>>;
type Census = [number, number, number, number, number, number, number, number];
type Row = [id: string, name: string, state: string, lat: number, lon: number, census: Census, note: string, extra?: Extra];

/** The counts of 1881 to 1911 for the towns the Mania has already, whose earlier ones are in its own table (growthData.ts). */
const LATER: Record<string, [number, number, number, number]> = {
  london: [3830, 4228, 4536, 4522], reading: [42, 60, 72, 88], oxford: [35, 46, 49, 53], swindon: [19.9, 33, 45, 50.7], bath: [52, 52, 50, 51], bristol: [207, 268, 329, 357],
  taunton: [16.6, 18, 21, 22.6], exeter: [37.7, 38, 47, 48.7], plymouth: [140, 165, 190, 207], southampton: [60, 82, 105, 119], winchester: [17.8, 19, 21, 23.4], basingstoke: [6.7, 8, 9.8, 11.5],
  portsmouth: [128, 159, 188, 231], salisbury: [14.8, 15.5, 17.1, 21.2], dorchester: [7.6, 7.9, 9.5, 9.8], redhill: [9, 12, 15, 17], brighton: [107, 115, 123, 131], tonbridge: [10, 10.5, 12.7, 14.8],
  ashford: [9.7, 10.7, 12.8, 13.7], canterbury: [21.7, 23, 24.9, 24.6], folkestone: [18.8, 23.9, 30.7, 33.5], dover: [30.3, 33.3, 42, 43.6], hastings: [42, 63, 65.5, 61],
  chelmsford: [9.9, 11, 12.6, 18], colchester: [28.4, 34.6, 38.4, 43.5], ipswich: [50.5, 57.4, 66.6, 73.9], stortford: [6.7, 6.6, 7.1, 8.7], cambridge: [35.4, 37, 38.4, 40],
  norwich: [88, 101, 112, 121.5], yarmouth: [46.2, 49.3, 51.3, 55.9], peterborough: [21.2, 25.2, 30.9, 33.6],
  rugby: [9.9, 11.3, 16.8, 21.8], coventry: [42.1, 52.7, 70, 106], birmingham: [401, 478, 523, 560], wolverhampton: [94, 104, 118, 126], stafford: [20, 20.3, 20.9, 23.4], stoke: [152, 180, 214, 235],
  shrewsbury: [26.5, 27, 28.4, 29.4], worcester: [40.4, 42.9, 46.6, 48], cheltenham: [44, 45, 49.4, 48.9], gloucester: [26, 33, 43, 50], derby: [81, 94, 106, 123], nottingham: [130, 175, 215, 240],
  leicester: [122, 174, 212, 227], northampton: [52, 61, 87, 90], lincoln: [37.3, 41.5, 48.8, 57.3], chesterfield: [12.2, 13.2, 27.2, 37.4],
  sheffield: [285, 324, 381, 455], normanton: [8.5, 10.2, 12.4, 15], leeds: [309, 368, 429, 446], bradford: [194, 240, 280, 288], halifax: [60, 80, 100, 101.6], huddersfield: [60, 80, 95, 108],
  wakefield: [30.9, 33, 41.4, 51.5], rochdale: [58, 68, 83, 91], todmorden: [14, 19, 25, 25.4], manchester: [540, 703, 765, 900], stockport: [59.6, 70.3, 92.8, 108.7], crewe: [24.4, 28.8, 42.1, 45],
  chester: [36.8, 37.1, 38.3, 39], birkenhead: [70, 95, 111, 131], liverpool: [552, 630, 685, 746], newton: [10.6, 12.9, 16.7, 18.5], wigan: [48, 55, 61, 75], preston: [96.5, 107.6, 113, 117],
  fleetwood: [6.7, 9.3, 12.1, 15.9], lancaster: [20.7, 31, 40.3, 41.4], kendal: [13.7, 14.4, 14.2, 14], carlisle: [35.9, 39.2, 45.5, 46.4], selby: [6.1, 6.2, 7.8, 9], hull: [154, 200, 240, 278],
  york: [49.5, 67, 77.9, 82.3], scarborough: [30.5, 33.8, 38.2, 37.2], darlington: [35.1, 38, 44.5, 55.6], auckland: [10.1, 10.5, 11.9, 13.8], stockton: [41, 49.7, 51.5, 52.2],
  middlesbrough: [55.9, 75.5, 91.3, 104.8], durham: [14.9, 14.9, 14.7, 17.5], sunderland: [116.5, 131, 146, 151], newcastle: [211, 272, 325, 384], hexham: [6, 6.1, 7.1, 8.4], berwick: [14, 13.4, 13.4, 13.1],
  cardiff: [82.8, 129, 164, 182], merthyr: [48.9, 59, 69.2, 81], swansea: [65.6, 90.3, 94.5, 114.7], bangor: [12, 12.8, 13.5, 14], holyhead: [10, 10.1, 10.7, 11.6],
  dumfries: [17.1, 17.8, 18.5, 19], glasgow: [555, 658, 762, 784], paisley: [55.6, 66.4, 79.4, 84.5], greenock: [66.7, 63.5, 68.1, 75.1], ayr: [20.8, 24.8, 28.7, 33], falkirk: [13.2, 17.3, 29.3, 33.6],
  edinburgh: [295, 330, 394, 401], stirling: [16, 16.8, 18.4, 21.2], perth: [28.9, 30, 32.9, 35.9], dundee: [140, 153, 161, 165],
  windsor: [12.3, 12.3, 14.1, 12.7], guildford: [10.9, 14.3, 15.9, 23.8], maidstone: [29.6, 32.1, 33.5, 35.5], 'rochester-kent': [68, 85, 101, 118], gravesend: [23.3, 23.9, 27.2, 28.1],
  margate: [16, 18.4, 23.1, 27.1], ramsgate: [22.7, 24.7, 27.7, 29.6], 'tunbridge-wells': [24.3, 27.9, 33.4, 35.7], lewes: [11.2, 11, 11.2, 10.9], chichester: [8.1, 8.5, 11, 12.6], newbury: [8, 10, 11, 12],
  trowbridge: [11, 11.7, 11.5, 11.8], frome: [9.4, 9.6, 11, 10.9], yeovil: [9.5, 10, 11.7, 13.8], weymouth: [13.7, 13.9, 19.8, 22.3], poole: [12.3, 15.4, 19.5, 38.9], barnstaple: [12.3, 13, 14.1, 14.5],
  truro: [10.6, 11.1, 11.6, 11.3], penzance: [12.4, 12.4, 13.1, 13.5], falmouth: [7, 9, 11.8, 13.1], hertford: [7.7, 7.5, 9.3, 10.4], 'st-albans': [10.9, 12.9, 16, 18.1], luton: [24, 30, 36.4, 50],
  bedford: [19.5, 28, 35.1, 39.2], ely: [8.2, 8, 7.7, 7.9], 'kings-lynn': [18.5, 18.4, 20.3, 20.2], 'bury-st-edmunds': [16.1, 16.6, 16.3, 16.8], lowestoft: [19.7, 23.3, 29.9, 33.8],
  'newport-wales': [38, 54.7, 67.3, 83.7], 'boston-lincs': [14.9, 14.6, 15.7, 16.7], grimsby: [29, 52, 63, 75], grantham: [17, 16.7, 17.6, 20.1], 'newark-notts': [14, 14.5, 15, 16.4],
  doncaster: [21, 25.9, 28.9, 48.5], 'stamford-lincs': [8.8, 8.4, 8.2, 9.6], monmouth: [6.1, 5.5, 5.1, 5.3], kidderminster: [24.3, 24.8, 24.7, 24.3], leamington: [22.9, 23.1, 26.9, 26.7],
  banbury: [12.1, 12.8, 13, 13.5], hereford: [19.8, 20.3, 21.4, 22.6], whitby: [14, 13.1, 11.8, 11.1], dunfermline: [17, 19.6, 25, 28.1], wrexham: [10.9, 12.6, 15, 18.4], kirkcaldy: [18, 23, 34, 39.6],
  carmarthen: [10.5, 10.3, 10, 10.2], hawick: [16.2, 19.2, 17.3, 16.9], llanelly: [19.8, 23.9, 25.6, 32.1], kilmarnock: [25.8, 28.4, 34.2, 34.7], kelso: [4.6, 4.2, 4, 4],
};

/** What is said of a town in 1848, where the Mania's words for it are out of date. */
const NOTES: Record<string, string> = {
  london: 'The greatest city in the world and the money market of the world, and the end of every line worth having. The termini stand round its edge at Euston Square, Paddington, London Bridge and Shoreditch, for no company has been let into the middle.',
  oxford: 'The University wanted no railway near its young men, and got a branch from Didcot in 1844. The broad gauge has its Act to go on to Birmingham.',
  exeter: 'The cathedral city of the West. The broad gauge goes on from here along the sea wall toward Plymouth, on ordinary engines, now that Mr. Brunel\'s atmospheric pipe has been given up as a bad job.',
  plymouth: 'With Devonport and the dockyard. The South Devon is within a few miles of it, over some of the worst gradients in England.',
  portsmouth: 'The Navy\'s port, with Portsea and Gosport. The Brighton reached it along the coast last summer, and the South Western is coming in from the other side.',
  salisbury: 'The cathedral city and the gateway to the West by the southern road. The South Western has a branch here from Bishopstoke, and an Act to go on to Yeovil and Exeter that it has no money for.',
  dorchester: 'The county town of Dorset, at the end of Mr. Castleman\'s corkscrew line from Southampton.',
  dover: 'The packet port for Calais and Ostend, reached under Shakespeare Cliff. The mails for the Continent go this way.',
  canterbury: 'The cathedral city, on the South Eastern\'s roundabout line from Ashford to Thanet. London is far nearer by the old Dover road than it is by the railway.',
  hastings: 'A watering place the Brighton has reached and the South Eastern means to.',
  colchester: 'Where the Eastern Counties\' money ran out in 1843. The Ipswich men built the rest for themselves.',
  ipswich: 'A Suffolk port and the seat of the Ransomes\' plow works. Its own Eastern Union runs to Colchester and Bury, and is making for Norwich.',
  stortford: 'Malt for the London breweries, on the Eastern Counties\' line to Cambridge.',
  cambridge: 'The University and the fen corn trade. The Eastern Counties put its station a mile out of town to please the dons.',
  norwich: 'The old weaving city of the East. Trains reach London by way of Ely and Cambridge, and take their time about it.',
  peterborough: 'A small cathedral city on the edge of the fens. Three railways come to it from the side, and Mr. Denison\'s Great Northern means to go straight through the middle.',
  rugby: 'The school, and the junction for the Midland, the Trent Valley and Birmingham. Every train from the North to London passes here.',
  stafford: 'Boots and shoes. The Trent Valley line, opened last year, brings the Liverpool expresses here from Rugby without going near Birmingham.',
  stoke: 'Stoke, Burslem, Hanley and Longton, with the china and earthenware of the world. The North Staffordshire will open its first line this spring.',
  shrewsbury: 'The county town of Shropshire and the door to Wales. Lines from Chester, Birmingham and Hereford have their Acts and are all coming to it.',
  worcester: 'Gloves, porcelain and the Severn. The Oxford, Worcester and Wolverhampton has been about to reach it for three years.',
  gloucester: 'A Severn port where the narrow gauge from Birmingham meets the broad gauge from Bristol. Every bale changes trains here, and the porters lose half the parcels.',
  derby: 'Silk mills, and the head office and shops of the Midland.',
  northampton: 'Boots and shoes, on a branch of the North Western that goes on down the Nene to Peterborough.',
  lincoln: 'A cathedral on a hill above the wheat and the sheep of the wolds. The Midland is here from Nottingham, and two more lines are on their way.',
  sheffield: 'Cutlery and crucible steel. The new line under the Pennines by the Woodhead tunnel brings Manchester within two hours.',
  bradford: 'Worsted, the fastest-growing town in England, joined to Leeds at last in 1846.',
  huddersfield: 'Fancy woolens. The North Western is boring three miles through the hill at Standedge to bring Manchester trains here.',
  crewe: 'A farm in Cheshire in 1837 and now the North Western\'s works town, where four lines meet.',
  fleetwood: 'A port laid out on the sandhills by Sir Peter Hesketh-Fleetwood. The Scotch steamers have gone since the trains began to run over Shap, and the town is half built.',
  lancaster: 'The county town. The West Coast line to Carlisle climbs away from here over Shap Fell.',
  kendal: 'Woolens and snuff at the edge of the Lakes. Mr. Wordsworth did not want a railway to Windermere, and has got one.',
  carlisle: 'The border city, where the line over Shap ends and the Caledonian begins.',
  york: 'The minster, the races, and the home of George Hudson, three times Lord Mayor and the Railway King. The whole city holds his shares.',
  scarborough: 'A spa and bathing place on the Yorkshire coast. Mr. Hudson\'s excursion trains fill it on Saturdays.',
  middlesbrough: 'A coal-shipping town laid out by the Peases at the mouth of the Tees. Mr. Bolckow and Mr. Vaughan roll iron here. There is said to be ore in the hills behind it.',
  newcastle: 'With Gateshead across the Tyne. Coal, glass, chemicals and Mr. Stephenson\'s locomotive works, and Mr. Stephenson\'s High Level Bridge going up between the two towns.',
  berwick: 'The last town in England. Trains come to both banks of the Tweed, and passengers cross in between by omnibus until the Royal Border Bridge is done.',
  cardiff: 'The Marquess of Bute\'s dock, where the Taff Vale brings down the iron and coal of the valleys.',
  swansea: 'Copper smelting, coal and the Cornish ore barques. The South Wales Railway is building to it on the broad gauge.',
  bangor: 'Slate, and the Menai Strait. Mr. Stephenson is about to float iron tubes across it for the Holyhead trains to run through.',
  holyhead: 'The packet station for Dublin and the Irish mail, at the far end of the Chester and Holyhead\'s unfinished line.',
  dumfries: 'The Queen of the South, and Burns\'s town. The Nithsdale line from Glasgow to Carlisle comes through it, if its shareholders will pay.',
  edinburgh: 'With Leith. The capital, the law courts, the banks and the publishers. Trains come up from Berwick and Glasgow to the station under the North Bridge, and the ferry for Fife goes from Granton.',
  stirling: 'The castle, and the gateway to the Highlands. The Scottish Central will open through it to Perth this spring.',
  perth: 'The Fair City on the Tay. Every line north to Aberdeen and Inverness must pass it.',
  dundee: 'Linen and the new jute trade, across the Tay from Fife.',
  windsor: 'The Castle and Eton across the river. Two railways are racing to it, now that the Queen has let it be known she would not object.',
  guildford: 'The county town of Surrey, in the gap of the North Downs. The South Western has a branch here that might go on to Portsmouth.',
  maidstone: 'Paper mills and hops. The county town of Kent has a branch railway, and wants a main line.',
  'rochester-kent': 'With Chatham and the dockyard on the Medway. Trains reach Strood, on the wrong side of the bridge.',
  gravesend: 'Where the Thames steamers land the day trippers and the river pilots take ship. A railway runs on to Strood through the old canal tunnel.',
  margate: 'The Londoner\'s sea-bathing place. The South Eastern gets there by way of Tonbridge, Ashford and Canterbury, a hundred miles to go seventy.',
  ramsgate: 'A harbor of refuge and a watering place on the Isle of Thanet.',
  'tunbridge-wells': 'The spa of the Weald, on a branch of the South Eastern.',
  lewes: 'The county town of Sussex under the Downs, on the Brighton\'s line to Hastings.',
  chichester: 'A cathedral city and corn market on the coast line to Portsmouth.',
  newbury: 'On the Kennet and Avon Canal, with a corn market and the downs all round. The Berks and Hants branch came in December.',
  barnstaple: 'The market of north Devon on the Taw. Lord Fortescue has an Act for a railway, and a quarrel over what gauge it should be.',
  hertford: 'The county town on the Lea, with malt for the London breweries.',
  bedford: 'Lace and the Ouse barges, on a branch of the North Western. The Midland has an Act to come through from Leicester, and is in no hurry.',
  ely: 'The cathedral on its island in the Fens, where the lines for Norwich, Lynn and Peterborough part.',
  'kings-lynn': 'The old port of the Fens. It has a railway to Ely now, and the railway cannot pay its bailiffs.',
  'bury-st-edmunds': 'The abbey ruins and the corn and cattle of west Suffolk, at the end of the line from Ipswich.',
  lowestoft: 'A fishing town on the easternmost point of England. Mr. Peto has bought the harbor and the hall, and brought the railway.',
  'boston-lincs': 'The port of the Lincolnshire fens on the Witham, under its great church tower. The Great Northern\'s first trains will run here.',
  grimsby: 'A decayed old port on the Humber. The Sheffield company is digging the largest dock on the east coast.',
  grantham: 'On the Great North Road, where the Great Northern\'s direct line will come when there is money to build it.',
  doncaster: 'The St. Leger, the corn market, and Mr. Denison\'s home town. The Great Northern will come through it or he will know why.',
  'stamford-lincs': 'A stone town on the Great North Road. The Marquess of Exeter kept the Great Northern away from Burghley, and the town will be on a branch forever.',
  hereford: 'Cider, cattle and the cathedral, in a county that has never seen a railway but has Acts for three.',
  whitby: 'Jet, whaling ships and the Abbey on the cliff. Mr. Hudson has put engines on the old horse railway and is building lodging houses.',
  leamington: 'The Royal Spa, new and genteel, beside old Warwick, on a branch from Coventry.',
  wrexham: 'Coal, iron and the Denbighshire collieries, on the line from Chester to Shrewsbury.',
};

/** What some towns ship and draw in 1848 beyond what the Mania's table says, before the scenario scales it. */
const BUSIER: Record<string, Extra> = {
  cardiff: { ships: { merchandise: 60, passengers: 90 }, draws: { coal: 4 } },
  crewe: { ships: { merchandise: 20, passengers: 60 } },
  swindon: { ships: { merchandise: 10, passengers: 50 } },
  middlesbrough: { industry: 'iron', ships: { coal: 80, merchandise: 60, passengers: 50 } },
};

const SEA: Extra = { port: 'sea' };
const COAL = (n: number): Extra => ({ industry: 'coal', ships: { coal: n } });

const ROWS: Row[] = [
  // The North West.
  ['warrington', 'Warrington', 'England', 53.39, -2.59, [18.9, 22.9, 26.4, 32.1, 41.5, 52.7, 64, 72], 'Wire, files and soap at the first bridge over the Mersey, where the line from Crewe comes up to the Liverpool and Manchester.', { water: 'canal', ships: { merchandise: 70 } }],
  ['st-helens', 'St. Helens', 'England', 53.45, -2.73, [11.8, 15, 20.2, 45.1, 57.4, 71.3, 84.4, 96.6], 'Plate glass, copper smoke and coal, with a canal and a little railway of its own down to Widnes.', { ...COAL(260), water: 'canal' }],
  ['bolton', 'Bolton', 'England', 53.58, -2.43, [51, 61, 70.4, 82.9, 105, 135, 168, 181], 'Fine spinning. Crompton\'s mule was made here and its inventor died poor.', { ships: { merchandise: 180, passengers: 200 } }],
  ['bury', 'Bury', 'England', 53.59, -2.3, [20.7, 25.5, 30.4, 38.6, 52.2, 57.2, 58, 58.6], 'Calico, woolens and the birthplace of Sir Robert Peel. The East Lancashire\'s shops are here.', { ships: { merchandise: 80 } }],
  ['oldham', 'Oldham', 'England', 53.54, -2.11, [42.6, 52.8, 72.3, 82.6, 111, 131, 137, 147.5], 'Hats, and coarse cotton by the thousand bales. It will have more spindles than any town in the world.', { hilly: true, ships: { merchandise: 160, passengers: 180 } }],
  ['blackburn', 'Blackburn', 'England', 53.75, -2.48, [36.6, 46.5, 63.1, 76.3, 104, 120, 127.6, 133], 'Weavers of cotton for India, by the mile.', { water: 'canal', ships: { merchandise: 140, passengers: 160 } }],
  ['burnley', 'Burnley', 'England', 53.79, -2.24, [14.2, 20.8, 28.7, 40.9, 58.8, 87, 97, 106.3], 'A mill town under Pendle, with its coal beneath it. It will weave more cotton than any place on earth.', { hilly: true, water: 'canal', industry: 'coal', ships: { coal: 120, merchandise: 60 } }],
  ['blackpool', 'Blackpool', 'England', 53.82, -3.05, [1.3, 2.2, 3.5, 6.1, 14.2, 23.8, 47.3, 60.7], 'Seven miles of sand and a few lodging houses, with a new branch railway. The mill hands of Lancashire have begun to find it.', { ...SEA, ships: { passengers: 90 } }],
  ['southport', 'Southport', 'England', 53.65, -3.0, [3.4, 4.8, 10.1, 18.1, 32.2, 41.4, 48.1, 51.6], 'Sands, sandhills and genteel terraces. Liverpool merchants would live here if they could get to their offices.', { ...SEA, ships: { passengers: 90 } }],
  ['macclesfield', 'Macclesfield', 'England', 53.26, -2.13, [32.6, 39, 36.1, 35.4, 37.5, 36, 34.6, 34.8], 'Silk, thrown and woven under the edge of the Peak.', { hilly: true, water: 'canal', ships: { merchandise: 60 } }],
  ['buxton', 'Buxton', 'England', 53.26, -1.91, [1.6, 1.7, 2.1, 3.7, 6, 7.4, 10.2, 10], 'The Duke of Devonshire\'s spa, a thousand feet up in the Peak. Any straight line from Derby to Manchester must climb past it.', { hilly: true, ships: { merchandise: 40, passengers: 50 } }],
  ['barrow', 'Barrow-in-Furness', 'England', 54.11, -3.23, [0.2, 0.45, 3.1, 18.9, 47, 52, 57.6, 63.8], 'A few fishermen\'s cottages and a jetty for shipping iron ore. Mr. Schneider has been digging in the hills behind it.', { ...SEA, industry: 'iron', ships: { merchandise: 60, passengers: 20 }, draws: { coal: 1.5 } }],
  ['whitehaven', 'Whitehaven', 'England', 54.55, -3.59, [16, 18.9, 18.8, 18.5, 19.3, 19.4, 19.3, 19], 'Lord Lonsdale\'s town, with pits that run out under the sea.', { ...SEA, ...COAL(220) }],
  ['maryport', 'Maryport', 'England', 54.71, -3.5, [5.3, 5.7, 6, 7.4, 8.1, 8.8, 10.5, 11.4], 'A small coal port on the Solway, with a railway to Carlisle that George Stephenson laid out and pays better than most.', { ...SEA, ...COAL(140) }],
  // Yorkshire and the North East.
  ['barnsley', 'Barnsley', 'England', 53.55, -1.48, [12.3, 13.4, 17.9, 23, 29.8, 35.4, 41.1, 50.6], 'Linen on top and the best steam coal in Yorkshire underneath.', { ...COAL(260), water: 'canal' }],
  ['skipton', 'Skipton', 'England', 53.96, -2.02, [4.8, 5, 4.5, 6.1, 9.1, 10.4, 12, 13], 'The castle, sheep and the gate of the Dales. North of here there is nothing but fell all the way to Carlisle.', { hilly: true, water: 'canal', ships: { livestock: 50 } }],
  ['harrogate', 'Harrogate', 'England', 53.99, -1.54, [3.4, 3.7, 4.7, 6.8, 9.5, 13.9, 28.4, 33.7], 'Sulphur water at so much a glass, for people who can afford to be ill.', { ships: { passengers: 90 } }],
  ['hartlepool', 'Hartlepool', 'England', 54.69, -1.21, [5.2, 9.5, 26, 35.6, 46.9, 64.9, 86.3, 84.9], 'The old port on its headland, and Mr. Ward Jackson\'s new docks at the West end of the bay.', { ...SEA, ships: { coal: 120, merchandise: 60 }, draws: { coal: 2 } }],
  ['goole', 'Goole', 'England', 53.7, -0.88, [2.9, 4.7, 5.9, 7.7, 10.4, 15.4, 16.6, 20.3], 'The canal company\'s port on the Ouse, fifty miles from the sea. The Lancashire and Yorkshire is coming for it.', { port: 'river', water: 'canal', ships: { merchandise: 90 }, draws: { coal: 1 } }],
  ['bridlington', 'Bridlington', 'England', 54.08, -0.19, [5.2, 5.8, 5.8, 6.6, 8.1, 9, 12.5, 14.3], 'An old quay and a new one, with bathing machines between.', { ...SEA, ships: { passengers: 50 } }],
  // The Midlands and the East.
  ['burton', 'Burton-on-Trent', 'England', 52.8, -1.64, [7, 8, 13.7, 20.4, 39.3, 46, 50.4, 48.3], 'Bass, Allsopp and the hard water that makes pale ale. The breweries send it to India, and would send it to London if it did not go round by the canal.', { water: 'canal', ships: { merchandise: 160, passengers: 50 } }],
  ['wolverton', 'Wolverton', 'England', 52.06, -0.81, [1.3, 2.1, 2.4, 3, 3.6, 4.1, 5.3, 7.4], 'The North Western\'s carriage shops and refreshment rooms, half way to Birmingham, with the junction at Bletchley close by.', { ships: { passengers: 40 } }],
  ['hitchin', 'Hitchin', 'England', 51.95, -0.28, [6.1, 7.1, 7.7, 8.9, 9, 8.9, 10.1, 11.9], 'Lavender water and a corn market, where the Great Northern\'s line to York leaves the Chilterns.'],
  ['skegness', 'Skegness', 'England', 53.14, 0.34, [0.3, 0.4, 0.3, 0.35, 1.3, 1.5, 2.1, 3.8], 'A few farmers\' lodgings behind the sandhills. The Earl of Scarbrough owns all of it.', { ...SEA, ships: { passengers: 40 } }],
  ['cromer', 'Cromer', 'England', 52.93, 1.3, [1.2, 1.4, 1.4, 1.4, 1.6, 2.2, 3.8, 4.1], 'Crabs, cliffs and the summer houses of the Norwich bankers.', { ...SEA, ships: { passengers: 30 } }],
  ['harwich', 'Harwich', 'England', 51.94, 1.28, [3.8, 4.5, 5.1, 6.1, 7.8, 8.2, 10, 13.6], 'The old packet station for Holland, dying since the mails went to London. A railway might bring them back.', { ...SEA, ships: { merchandise: 40, passengers: 40 } }],
  ['southend', 'Southend', 'England', 51.54, 0.71, [1.1, 1.3, 1.7, 2.8, 8, 12.3, 28.9, 62.7], 'A terrace, a mile and a quarter of pier, and the mud. It is the nearest sea to London.', { ...SEA, ships: { passengers: 50 } }],
  // The South and the West.
  ['eastbourne', 'Eastbourne', 'England', 50.77, 0.28, [3, 3.4, 5.8, 10.4, 22, 35, 43.3, 52.5], 'Four villages under Beachy Head. The Earl of Burlington owns the ground between them, and has a plan for it.', { ...SEA, ships: { passengers: 60 } }],
  ['newhaven', 'Newhaven', 'England', 50.79, 0.05, [1, 1.4, 1.9, 2.6, 4, 4.8, 6.8, 6.7], 'The mouth of the Ouse, where the Brighton has begun to run steamers to Dieppe.', { ...SEA, ships: { merchandise: 30, passengers: 40 } }],
  ['bournemouth', 'Bournemouth', 'England', 50.72, -1.88, [0.3, 0.7, 1.9, 5.9, 16.9, 37.8, 59.8, 78.7], 'Pine trees, a few villas and a good many consumptives. The town wants no railway, and says so.', { ...SEA, ships: { passengers: 50 } }],
  ['torquay', 'Torquay', 'England', 50.46, -3.53, [6, 11.5, 16.4, 21.7, 24.8, 25.5, 33.6, 38.8], 'Villas and palm trees, for invalids whose doctors have said Madeira and whose purses have said Devon.', { ...SEA, hilly: true, ships: { passengers: 70 } }],
  ['newton-abbot', 'Newton Abbot', 'England', 50.53, -3.61, [4.5, 5, 5.3, 6.1, 8, 10.9, 12.5, 13.7], 'Clay and cider, and the South Devon\'s shops at the foot of the banks.', { hilly: true }],
  // Wales.
  ['pontypridd', 'Pontypridd and the Rhondda', 'Wales', 51.6, -3.34, [1, 2, 6, 25, 60, 95, 130, 170], 'A chain works and an old bridge, where the two Rhondda valleys come down. They are full of trees. There is steam coal under them, very deep.', { ...COAL(160), hilly: true }],
  ['barry', 'Barry', 'Wales', 51.4, -3.28, [0.1, 0.1, 0.1, 0.1, 0.5, 13.3, 27, 33.8], 'An island, a creek and seventeen cottages, eight miles down the coast from the Marquess of Bute\'s dock.', { ...SEA, draws: { coal: 8 }, ships: { passengers: 5 } }],
  ['brecon', 'Brecon', 'Wales', 51.95, -3.39, [5.7, 6.1, 5.6, 6.3, 6.6, 5.9, 5.9, 5.9], 'A garrison and a market behind the Beacons.', { hilly: true }],
  ['abergavenny', 'Abergavenny', 'Wales', 51.82, -3.02, [4.2, 4.8, 4.6, 4.8, 6.9, 7.7, 7.8, 8.5], 'A market town at the top of the Usk, with the ironworks of Blaenavon over the hill.', { hilly: true }],
  ['aberystwyth', 'Aberystwyth', 'Wales', 52.41, -4.08, [4.9, 5.2, 5.6, 6.9, 7.1, 6.7, 8, 8.4], 'Lead ore, herrings and sea bathing, two days by coach from anywhere.', { ...SEA, hilly: true, ships: { passengers: 50 } }],
  ['llandudno', 'Llandudno', 'Wales', 53.32, -3.83, [0.3, 1.1, 2.3, 2.8, 4.8, 7.3, 9.3, 10.5], 'Copper miners\' cottages under the Great Orme. Mr. Mostyn of Gloddaeth is thinking of a bathing place.', { ...SEA, ships: { passengers: 40 } }],
  ['neyland', 'Neyland', 'Wales', 51.71, -4.94, [0.2, 0.2, 0.9, 1.5, 1.7, 2.1, 2.8, 2.6], 'A beach on Milford Haven, the finest harbor in the kingdom and the farthest from everybody. Mr. Brunel wants Atlantic steamers here.', { ...SEA, ships: { merchandise: 30, passengers: 30, livestock: 30 } }],
  ['fishguard', 'Fishguard', 'Wales', 51.99, -4.98, [2, 2.3, 1.9, 1.7, 2, 1.9, 2, 2.9], 'Where the French landed in 1797 and thought better of it. It is the shortest way from South Wales to Ireland.', { ...SEA, ships: { livestock: 30, passengers: 30 } }],
  ['oswestry', 'Oswestry', 'England', 52.86, -3.05, [4.6, 4.8, 5.4, 7.3, 7.9, 8.5, 9.6, 10], 'Welsh cattle and flannel on the English side of the dyke.', { ships: { livestock: 40 } }],
  // Scotland south of the Tay.
  ['carstairs', 'Carstairs', 'Scotland', 55.69, -3.68, [0.5, 0.9, 1, 1.1, 1.2, 1.2, 1.3, 1.4], 'A junction on a moor, where the Caledonian\'s trains will be cut in two for Edinburgh and Glasgow.', { hilly: true }],
  ['motherwell', 'Motherwell', 'Scotland', 55.79, -3.99, [0.7, 1.5, 2.9, 6.9, 12.9, 18.7, 30.4, 40.4], 'A Lanarkshire hamlet with coal and blackband ironstone lying together under it.', { industry: 'coal', ships: { coal: 320, merchandise: 60 } }],
  ['stranraer', 'Stranraer', 'Scotland', 54.9, -5.03, [4.4, 5.7, 6.3, 5.9, 6.4, 6.2, 6, 6.4], 'At the head of Loch Ryan, and the shortest crossing there is to Ireland.', { ...SEA, ships: { livestock: 50, passengers: 40 } }],
  // Scotland beyond the Tay.
  ['arbroath', 'Arbroath', 'Scotland', 56.56, -2.58, [14.6, 17, 17.6, 20, 21.8, 22.8, 22.4, 20.6], 'Sailcloth, smoked haddock and the ruined abbey.', { ...SEA, ships: { merchandise: 40 } }],
  ['forfar', 'Forfar', 'Scotland', 56.64, -2.89, [8.4, 9.3, 9.3, 11, 12.8, 12.8, 11.4, 10.8], 'Coarse linen, and the market of Strathmore.'],
  ['montrose', 'Montrose', 'Scotland', 56.71, -2.47, [13.4, 15.2, 14.6, 14.5, 14.9, 13, 12.4, 10.9], 'Flax ships from Riga, tied up in the basin behind the town.', { ...SEA }],
  ['aberdeen', 'Aberdeen', 'Scotland', 57.15, -2.1, [63, 72, 74, 88, 105, 122, 154, 164], 'The granite city. Its cattle go south to Smithfield by steamer, and lose a stone apiece on the way.', { ...SEA, ships: { livestock: 140, merchandise: 90, passengers: 160 } }],
  ['peterhead', 'Peterhead', 'Scotland', 57.51, -1.78, [5, 4.8, 7.5, 8.6, 10.9, 12.2, 11.8, 13.6], 'Greenland whalers and herring boats at the corner of Scotland.', { ...SEA, ships: { merchandise: 50 } }],
  ['huntly', 'Huntly', 'Scotland', 57.45, -2.79, [2.7, 3.1, 3.4, 3.6, 3.5, 3.8, 4.1, 4.2], 'The Gordons\' town in Strathbogie, among the cattle.', { ships: { livestock: 60 } }],
  ['elgin', 'Elgin', 'Scotland', 57.65, -3.32, [6.1, 6.3, 7.5, 7.3, 7.4, 7.8, 8.5, 8.7], 'The Lantern of the North, a ruined cathedral in the barley. There are a great many distilleries, some of them licensed.', { ships: { grain: 50, merchandise: 30 } }],
  ['inverness', 'Inverness', 'Scotland', 57.48, -4.22, [11, 12.8, 12.5, 14.5, 17.4, 19.2, 21.2, 22.2], 'The capital of the Highlands, a hundred and eighteen miles from Perth over the Grampians. The engineers who say it can be reached were laughed at by a committee of the Lords.', { ...SEA, ships: { livestock: 60, merchandise: 30, passengers: 60 } }],
  ['dingwall', 'Dingwall', 'Scotland', 57.6, -4.43, [2, 2, 2.1, 2.1, 2.2, 2.3, 2.5, 2.6], 'The county town of Ross, at the head of the Cromarty Firth.', { ...SEA, ships: { livestock: 40 } }],
  ['wick', 'Wick', 'Scotland', 58.44, -3.09, [5.5, 6.7, 7.5, 8.1, 8.1, 8.5, 7.9, 8.7], 'A thousand herring boats in August and the wind the rest of the year.', { ...SEA, ships: { merchandise: 50 } }],
  ['thurso', 'Thurso', 'Scotland', 58.59, -3.52, [2.5, 2.9, 3.4, 3.6, 4, 3.9, 3.7, 3.3], 'Paving stones for the streets of London, and the boat to Orkney. There is no town farther north on the mainland.', { ...SEA, ships: { merchandise: 30 } }],
  ['kyle', 'Kyle of Lochalsh', 'Scotland', 57.28, -5.71, [0.1, 0.1, 0.1, 0.1, 0.15, 0.2, 0.5, 0.6], 'A ferry to Skye and an inn.', { ...SEA, hilly: true, ships: { livestock: 30, passengers: 15 } }],
  ['mallaig', 'Mallaig', 'Scotland', 57.0, -5.83, [0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.3, 0.6], 'A few crofts at the end of the Road to the Isles, and the best herring in the Minch.', { ...SEA, hilly: true, ships: { merchandise: 25, passengers: 10 } }],
  ['fort-william', 'Fort William', 'Scotland', 56.82, -5.11, [1.1, 1.2, 1.1, 1.2, 1.6, 1.9, 2.1, 2.5], 'A barrack under Ben Nevis at the end of the Caledonian Canal.', { ...SEA, hilly: true, ships: { livestock: 40, passengers: 20 } }],
  ['oban', 'Oban', 'Scotland', 56.41, -5.47, [1.6, 1.7, 1.9, 2.4, 4, 4.9, 5.4, 5.6], 'The steamers for Mull, Staffa and Iona all call here, and since the Queen came so do the English.', { ...SEA, hilly: true, ships: { livestock: 40, passengers: 40 } }],
];

/** How much a town of the new list ships by its size, before the scenario scales it, beside what is said of it. */
function shipsFor(people: number): Partial<Record<Freight, number>> {
  const five = (n: number) => 5 * Math.round(n / 5);
  return {
    grain: Math.max(5, Math.min(30, five(people / 600))),
    livestock: Math.max(5, Math.min(25, five(people / 800))),
    merchandise: Math.max(5, Math.min(120, five(people / 400))),
    passengers: Math.max(5, Math.min(160, five(people / 180))),
  };
}

/** The most a town of this many people sends off, before the scenario scales it. */
const MOST: Partial<Record<Freight, (people: number) => number>> = {
  grain: () => 60, livestock: () => 60, coal: () => 1200, merchandise: (p) => p / 250, passengers: (p) => p / 120,
};

/**
 * A town's trade grows with its people, and some of these grew a hundredfold. What such a place sends off in 1848
 * is held down to what will be right for it in 1911, or the Rhondda would bury the country in coal.
 */
function atFirst(ships: Partial<Record<Freight, number>>, people: number, census: readonly number[]): Partial<Record<Freight, number>> {
  const last = census.at(-1)! * 1000;
  const grows = last / people;
  if (grows < 5) return ships;
  return Object.fromEntries(Object.entries(ships).map(([f, v]) => [f, Math.min(v ?? 0, (MOST[f as Freight]?.(last) ?? 200) / grows)]));
}

const round = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.max(100, Math.round(n / 100) * 100));

/** Every town's people, in thousands, at the eight counts. */
export const BRITISH_CENSUS: Record<string, number[]> = {
  ...Object.fromEntries(listed.map((c) => [c.id, [...MANIA_CENSUS[c.id]!, ...LATER[c.id]!]])),
  ...Object.fromEntries(ROWS.map((r) => [r[0], [...r[5]]])),
};

/** Every town of the scenario as it was in this year. */
export function britishTowns(year: number): City[] {
  const size = (row: number[]) => round(between(row, BRITISH_CENSUS_YEARS, year) * 1000);
  const old = listed.map((c): City => {
    const more = BUSIER[c.id];
    const population = size(BRITISH_CENSUS[c.id]!);
    return { ...c, ...more, population, note: NOTES[c.id] ?? c.note, ships: atFirst({ ...c.ships, ...more?.ships }, population, BRITISH_CENSUS[c.id]!) };
  });
  const fresh = ROWS.map(([id, name, state, lat, lon, census, note, extra]): City => {
    const population = size(census);
    const { ships, ...rest } = extra ?? {};
    return { id, name, state, lat, lon, population, note, town: true, ...rest, ships: atFirst({ ...shipsFor(population), ...ships }, population, census) };
  });
  return [...old, ...fresh].map((c) => ({ ...c, ships: Object.fromEntries(Object.entries(c.ships ?? {}).map(([k, v]) => [k, Math.max(0.05, Math.round((v ?? 0) * TRAFFIC * 20) / 20)])) }));
}
