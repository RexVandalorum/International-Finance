import type { Baron, City, Railroad, RailScenario } from '../types';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';
import { BRITISH_MORE_TOWNS, rowTown } from './britishMoreTowns';

// The Railway Mania: Great Britain, 1844 to 1848.
//
// In 1844 Britain has some two thousand miles of railway, built by a few
// dozen companies over the fifteen years since the Liverpool and Manchester.
// The best of them pay ten per cent, money is cheap after the bad years, and
// the Bank of England has just lowered its rate. In the next three years
// Parliament will pass Acts for nine thousand miles more, the whole middle
// class will hold scrip, and George Hudson of York will be the Railway King.
// Then, in October 1847, the money runs out.
//
// Money is in pounds sterling. Populations are rounded from the census of
// 1841, mileages are close to the lines as they ran, and capital is the
// share capital and loans of each company, rounded, to give the companies
// their right size against each other rather than to match one report.

const M = 1_000_000;

/** The towns, before the scenario scales what they ship. The Railway Interest starts from the same list (britishTowns.ts). */
export const listed: City[] = [
  // London and the South
  { id: 'london', name: 'London', state: 'England', lat: 51.51, lon: -0.12, population: 1_950_000, port: 'sea', note: 'The greatest city in the world, the money market of the world, and the end of every line worth having. Each company has its own terminus, at Euston Square, Paddington, Nine Elms, London Bridge, Shoreditch.', ships: { merchandise: 1100, passengers: 4200 }, draws: { grain: 7, livestock: 6, coal: 5 }, water: 'canal' },
  { id: 'reading', name: 'Reading', state: 'England', lat: 51.46, lon: -0.97, population: 19_000, note: 'Biscuits, beer and the Thames valley corn trade. The Great Western\'s first great station out of London.', ships: { merchandise: 30, passengers: 160, grain: 40 }, water: 'canal' },
  { id: 'oxford', name: 'Oxford', state: 'England', lat: 51.75, lon: -1.26, population: 24_000, note: 'The University wanted no railway near its young men, and got one in June 1844, by a branch from Didcot. The broad gauge looks north from here to Birmingham.', ships: { merchandise: 25, passengers: 140 }, water: 'canal' },
  { id: 'swindon', name: 'Swindon', state: 'England', lat: 51.56, lon: -1.78, population: 2_500, note: 'A hilltop market town and, below it, the Great Western\'s engine works and the junction for Gloucester. Every train stops ten minutes for refreshments, by contract.', ships: { passengers: 30 } },
  { id: 'bath', name: 'Bath', state: 'England', lat: 51.38, lon: -2.36, population: 53_000, note: 'The spa of the last century, past its best. Reached from London through Mr. Brunel\'s Box Tunnel.', ships: { merchandise: 30, passengers: 260 }, water: 'canal' },
  { id: 'bristol', name: 'Bristol', state: 'England', lat: 51.45, lon: -2.59, population: 125_000, port: 'sea', note: 'An old port losing ground to Liverpool. Its merchants built the Great Western to win it back, and the broad gauge runs from here to London, Exeter and Gloucester.', ships: { merchandise: 220, passengers: 600 }, draws: { coal: 1, grain: 1 }, water: 'canal' },
  { id: 'taunton', name: 'Taunton', state: 'England', lat: 51.02, lon: -3.1, population: 12_000, note: 'The county town of Somerset, on the Bristol and Exeter.', ships: { grain: 30, livestock: 25, passengers: 70 } },
  { id: 'exeter', name: 'Exeter', state: 'England', lat: 50.72, lon: -3.53, population: 31_000, note: 'The cathedral city of the West, reached by the broad gauge in May 1844. Plymouth lies fifty hard miles on.', ships: { merchandise: 30, livestock: 30, passengers: 150 } },
  { id: 'plymouth', town: true, hilly: true, name: 'Plymouth', state: 'England', lat: 50.37, lon: -4.14, population: 80_000, port: 'sea', note: 'With Devonport and the dockyard. A great port no railway reaches yet, for the line from Exeter must climb the edge of Dartmoor.', ships: { merchandise: 60, passengers: 200 } },
  { id: 'southampton', name: 'Southampton', state: 'England', lat: 50.9, lon: -1.4, population: 28_000, port: 'sea', note: 'The new docks open in 1842 and the mail steamers for the Peninsula, the West Indies and the East sail from here. The South Western\'s reason for being.', ships: { merchandise: 90, passengers: 260 } },
  { id: 'winchester', name: 'Winchester', state: 'England', lat: 51.06, lon: -1.31, population: 10_000, note: 'The old capital, on the South Western.', ships: { grain: 25, passengers: 60 } },
  { id: 'basingstoke', name: 'Basingstoke', state: 'England', lat: 51.27, lon: -1.09, population: 4_000, note: 'A market town where a line to Salisbury and the West could leave the South Western.', ships: { grain: 20, passengers: 30 } },
  { id: 'portsmouth', town: true, name: 'Portsmouth', state: 'England', lat: 50.8, lon: -1.09, population: 53_000, port: 'sea', note: 'The Navy\'s port, with Portsea and Gosport. Reached only by the ferry from the South Western\'s Gosport branch. The South Western and the Brighton both want it.', ships: { merchandise: 40, passengers: 220 } },
  { id: 'salisbury', town: true, name: 'Salisbury', state: 'England', lat: 51.07, lon: -1.79, population: 10_000, note: 'The cathedral city and the gateway to the West by the southern road. Whoever reaches it first may go on to Exeter.', ships: { grain: 30, livestock: 30, passengers: 60 } },
  { id: 'dorchester', town: true, name: 'Dorchester', state: 'England', lat: 50.71, lon: -2.44, population: 3_500, note: 'The county town of Dorset. Mr. Castleman\'s corkscrew line from Southampton would end here.', ships: { grain: 20, livestock: 20, passengers: 30 } },
  { id: 'redhill', name: 'Reigate Junction', state: 'England', lat: 51.24, lon: -0.17, population: 2_000, note: 'A junction in the fields where the South Eastern leaves the Brighton line for Dover. The South Eastern pays tolls for every train it runs to London.', ships: { passengers: 20 } },
  { id: 'brighton', name: 'Brighton', state: 'England', lat: 50.83, lon: -0.14, population: 47_000, port: 'sea', note: 'London-by-the-Sea since the line opened in 1841. Day trippers by the thousand in summer.', ships: { passengers: 700, merchandise: 20 } },
  { id: 'tonbridge', name: 'Tonbridge', state: 'England', lat: 51.2, lon: 0.27, population: 4_000, note: 'On the South Eastern, near the spa at Tunbridge Wells.', ships: { passengers: 60, grain: 15 } },
  { id: 'ashford', name: 'Ashford', state: 'England', lat: 51.15, lon: 0.87, population: 3_000, note: 'A Kentish market town on the South Eastern, where a branch could run to Canterbury and the coast.', ships: { grain: 25, livestock: 15, passengers: 40 } },
  { id: 'canterbury', town: true, name: 'Canterbury', state: 'England', lat: 51.28, lon: 1.08, population: 15_000, note: 'The cathedral city. Its little line to Whitstable carries coal from the barges.', ships: { grain: 30, passengers: 80 } },
  { id: 'folkestone', name: 'Folkestone', state: 'England', lat: 51.08, lon: 1.18, population: 4_000, port: 'sea', note: 'A fishing harbor the South Eastern bought outright and made into its packet port for Boulogne.', ships: { passengers: 140, merchandise: 30 } },
  { id: 'dover', name: 'Dover', state: 'England', lat: 51.13, lon: 1.31, population: 13_000, port: 'sea', note: 'The packet port for Calais and Ostend, reached under Shakespeare Cliff in February 1844. The mails for the Continent go this way.', ships: { passengers: 220, merchandise: 40 } },
  { id: 'hastings', town: true, name: 'Hastings', state: 'England', lat: 50.86, lon: 0.58, population: 12_000, port: 'sea', note: 'A watering place the Brighton and the South Eastern each mean to reach.', ships: { passengers: 140 } },
  // East Anglia
  { id: 'chelmsford', name: 'Chelmsford', state: 'England', lat: 51.73, lon: 0.47, population: 6_800, note: 'The county town of Essex, on the Eastern Counties.', ships: { grain: 40, livestock: 15, passengers: 50 } },
  { id: 'colchester', name: 'Colchester', state: 'England', lat: 51.89, lon: 0.9, population: 18_000, note: 'The Eastern Counties stopped here in 1843, fifty miles from London and well short of Norwich, its money spent. Ipswich men are raising their own line to meet it.', ships: { grain: 60, livestock: 20, passengers: 90 } },
  { id: 'ipswich', town: true, name: 'Ipswich', state: 'England', lat: 52.06, lon: 1.15, population: 25_000, port: 'sea', note: 'A Suffolk port and the seat of the Ransomes\' plow works.', ships: { grain: 80, merchandise: 30, passengers: 90 } },
  { id: 'stortford', name: 'Bishop\'s Stortford', state: 'England', lat: 51.87, lon: 0.16, population: 5_000, note: 'Where the Northern and Eastern stops, short of Cambridge. Leased to the Eastern Counties from 1844.', ships: { grain: 35, passengers: 30 } },
  { id: 'cambridge', town: true, name: 'Cambridge', state: 'England', lat: 52.2, lon: 0.12, population: 24_000, note: 'The University and the fen corn trade. The way north to Ely and Norwich runs through it.', ships: { grain: 60, passengers: 120 } },
  { id: 'norwich', name: 'Norwich', state: 'England', lat: 52.63, lon: 1.3, population: 62_000, note: 'The old weaving city of the East, still among the largest in England. Its only railway runs to the sea at Yarmouth, and none to London.', ships: { grain: 140, livestock: 80, merchandise: 40, passengers: 160 } },
  { id: 'yarmouth', name: 'Yarmouth', state: 'England', lat: 52.61, lon: 1.73, population: 27_000, port: 'sea', note: 'The herring port, joined to Norwich in May 1844.', ships: { merchandise: 40, passengers: 90, livestock: 20 } },
  { id: 'peterborough', town: true, name: 'Peterborough', state: 'England', lat: 52.57, lon: -0.24, population: 6_000, note: 'A small cathedral city on the edge of the fens, and the natural crossing for a direct line from London to York.', ships: { grain: 50, passengers: 30 } },
  // The Midlands
  { id: 'rugby', name: 'Rugby', state: 'England', lat: 52.37, lon: -1.26, population: 4_000, note: 'The school, and the junction where the Midland Counties meets the London and Birmingham. Every train from the North to London passes here, and pays the London and Birmingham for the last eighty miles.', ships: { passengers: 40 } },
  { id: 'coventry', name: 'Coventry', state: 'England', lat: 52.41, lon: -1.51, population: 31_000, note: 'Ribbons and watches.', ships: { merchandise: 40, passengers: 130 }, water: 'canal' },
  { id: 'birmingham', name: 'Birmingham', state: 'England', lat: 52.48, lon: -1.9, population: 183_000, note: 'The toyshop of Europe, for guns, buttons, pens, brass and every small thing made of metal. The hub of England, where the London, the Grand Junction, the Midland and the Gloucester lines all meet.', ships: { merchandise: 520, passengers: 700 }, draws: { coal: 3, merchandise: 1.5 }, water: 'canal' },
  { id: 'wolverhampton', industry: 'iron', name: 'Wolverhampton', state: 'England', lat: 52.59, lon: -2.13, population: 50_000, note: 'The Black Country, with coal pits, furnaces and nail-makers\' sheds as far as the eye can see, with Dudley, Walsall and Bilston.', ships: { coal: 500, merchandise: 120, passengers: 160 }, water: 'canal' },
  { id: 'stafford', name: 'Stafford', state: 'England', lat: 52.81, lon: -2.12, population: 9_000, note: 'Boots and shoes. The Grand Junction passes through, and a line down the Trent valley to Rugby would cut the corner off Birmingham.', ships: { merchandise: 20, passengers: 40 } },
  { id: 'stoke', town: true, name: 'The Potteries', state: 'England', lat: 53.0, lon: -2.18, population: 70_000, note: 'Stoke, Burslem, Hanley and Longton, with the china and earthenware of the world, made in six towns that no railway reaches.', ships: { merchandise: 120, coal: 80, passengers: 140 }, water: 'canal' },
  { id: 'shrewsbury', town: true, name: 'Shrewsbury', state: 'England', lat: 52.71, lon: -2.75, population: 18_000, note: 'The county town of Shropshire and the door to Wales. Lines from Chester, Birmingham and the broad gauge all aim at it.', ships: { livestock: 30, grain: 25, passengers: 80 } },
  { id: 'worcester', town: true, name: 'Worcester', state: 'England', lat: 52.19, lon: -2.22, population: 27_000, note: 'Gloves, porcelain and the Severn. Passed by the Birmingham and Gloucester at a distance.', ships: { merchandise: 30, grain: 30, passengers: 100 }, water: 'canal' },
  { id: 'cheltenham', name: 'Cheltenham', state: 'England', lat: 51.9, lon: -2.08, population: 31_000, note: 'A spa of retired colonels and Indian nabobs.', ships: { passengers: 180 } },
  { id: 'gloucester', name: 'Gloucester', state: 'England', lat: 51.86, lon: -2.25, population: 14_000, port: 'river', note: 'A Severn port where the narrow gauge from Birmingham meets the broad gauge from Bristol. From July 1844 every bale and passenger changes trains here, and the porters lose half the parcels.', ships: { grain: 40, merchandise: 50, passengers: 60 }, water: 'canal' },
  { id: 'derby', name: 'Derby', state: 'England', lat: 52.92, lon: -1.47, population: 33_000, note: 'Silk mills and the Midland\'s headquarters. Three companies met here until Mr. Hudson made them one.', ships: { merchandise: 50, coal: 60, passengers: 120 }, water: 'canal' },
  { id: 'nottingham', name: 'Nottingham', state: 'England', lat: 52.95, lon: -1.15, population: 52_000, note: 'Lace and stockings, and the coal of the Erewash valley.', ships: { merchandise: 70, coal: 120, passengers: 160 }, water: 'canal' },
  { id: 'leicester', name: 'Leicester', state: 'England', lat: 52.64, lon: -1.13, population: 48_000, note: 'Hosiery and wool.', ships: { merchandise: 60, livestock: 30, passengers: 130 }, water: 'canal' },
  { id: 'northampton', town: true, name: 'Northampton', state: 'England', lat: 52.24, lon: -0.9, population: 21_000, note: 'Boots and shoes. The town is said to have kept the London and Birmingham away, and now wants a branch to it.', ships: { merchandise: 30, passengers: 80 } },
  { id: 'lincoln', town: true, name: 'Lincoln', state: 'England', lat: 53.23, lon: -0.54, population: 13_000, note: 'A cathedral on a hill above the wheat and the sheep of the wolds.', ships: { grain: 60, livestock: 30, passengers: 50 }, water: 'canal' },
  { id: 'chesterfield', name: 'Chesterfield', state: 'England', lat: 53.24, lon: -1.42, population: 6_000, industry: 'coal', note: 'The crooked spire, and George Stephenson\'s pits and limeworks at Clay Cross.', ships: { coal: 220, passengers: 30 } },
  // The North
  { id: 'sheffield', hilly: true, industry: 'iron', name: 'Sheffield', state: 'England', lat: 53.38, lon: -1.47, population: 111_000, note: 'Cutlery and crucible steel. The North Midland passed it by at Rotherham, and the town is joined by a short line and resents it. A line over the Pennines to Manchester is being dug through the Woodhead tunnel.', ships: { merchandise: 140, coal: 160, passengers: 220 }, water: 'canal' },
  { id: 'normanton', name: 'Normanton', state: 'England', lat: 53.7, lon: -1.42, population: 1_500, note: 'A village where four railways meet, the North Midland, the York and North Midland and the Manchester and Leeds. Every train from London to York changes engines here.', ships: { coal: 80, passengers: 20 } },
  { id: 'leeds', name: 'Leeds', state: 'England', lat: 53.8, lon: -1.55, population: 152_000, note: 'The woolen cloth halls and flax mills, and the largest town in Yorkshire.', ships: { merchandise: 330, coal: 80, passengers: 520 }, draws: { coal: 1 }, water: 'canal' },
  { id: 'bradford', town: true, name: 'Bradford', state: 'England', lat: 53.79, lon: -1.75, population: 67_000, note: 'Worsted, the fastest-growing town in England, and no railway at all. It wants one to Leeds above everything.', ships: { merchandise: 160, passengers: 200 }, water: 'canal' },
  { id: 'halifax', hilly: true, name: 'Halifax', state: 'England', lat: 53.72, lon: -1.86, population: 28_000, note: 'Carpets and worsted, up the hill from the Manchester and Leeds at Sowerby Bridge.', ships: { merchandise: 90, passengers: 110 }, water: 'canal' },
  { id: 'huddersfield', town: true, hilly: true, name: 'Huddersfield', state: 'England', lat: 53.65, lon: -1.78, population: 25_000, note: 'Fancy woolens. The town would like a direct line to Manchester under Standedge.', ships: { merchandise: 90, passengers: 100 }, water: 'canal' },
  { id: 'wakefield', name: 'Wakefield', state: 'England', lat: 53.68, lon: -1.5, population: 18_000, note: 'The corn market of the West Riding.', ships: { grain: 60, coal: 60, passengers: 80 }, water: 'canal' },
  { id: 'rochdale', hilly: true, name: 'Rochdale', state: 'England', lat: 53.62, lon: -2.16, population: 25_000, note: 'Flannel and cotton, below the Summit tunnel.', ships: { merchandise: 70, passengers: 90 }, water: 'canal' },
  { id: 'todmorden', hilly: true, name: 'Todmorden', state: 'England', lat: 53.71, lon: -2.1, population: 8_000, note: 'A mill town in the narrow valley the Manchester and Leeds follows over the Pennines.', ships: { merchandise: 25, passengers: 30 } },
  { id: 'manchester', name: 'Manchester', state: 'England', lat: 53.48, lon: -2.24, population: 310_000, note: 'With Salford. Cottonopolis, with the mills and warehouses of the world\'s first industrial city, and the Anti-Corn Law League.', ships: { merchandise: 780, passengers: 1100, coal: 40 }, draws: { coal: 4, grain: 2, merchandise: 2 }, water: 'canal' },
  { id: 'stockport', name: 'Stockport', state: 'England', lat: 53.41, lon: -2.16, population: 50_000, note: 'Cotton and hats. The Manchester and Birmingham crosses the Mersey here on a viaduct of eleven million bricks.', ships: { merchandise: 90, passengers: 120 } },
  { id: 'crewe', name: 'Crewe', state: 'England', lat: 53.09, lon: -2.44, population: 800, note: 'A farm in Cheshire in 1837 and now the Grand Junction\'s works town, built where the lines from Chester and Manchester join the main line.', ships: { passengers: 20 } },
  { id: 'chester', name: 'Chester', state: 'England', lat: 53.19, lon: -2.89, population: 24_000, note: 'The walled city on the Dee, and the road to Holyhead and Ireland.', ships: { passengers: 140, livestock: 30, merchandise: 30 }, water: 'canal' },
  { id: 'birkenhead', name: 'Birkenhead', state: 'England', lat: 53.39, lon: -3.02, population: 8_000, port: 'sea', note: 'A new town across the Mersey from Liverpool, with docks being dug to rival it. Ferries to the Pier Head.', ships: { merchandise: 40, passengers: 160 } },
  { id: 'liverpool', name: 'Liverpool', state: 'England', lat: 53.41, lon: -2.99, population: 286_000, port: 'sea', note: 'The cotton port. Half the trade of America lands here, and the Liverpool party of merchants and bankers owns the railways that carry it inland.', ships: { merchandise: 900, passengers: 950 }, draws: { coal: 3, grain: 2, livestock: 2 }, water: 'canal' },
  { id: 'newton', name: 'Newton Junction', state: 'England', lat: 53.45, lon: -2.63, population: 3_000, note: 'Where the Grand Junction meets the Liverpool and Manchester, and the North Union leaves for Wigan and Preston.', ships: { passengers: 20 } },
  { id: 'wigan', industry: 'coal', name: 'Wigan', state: 'England', lat: 53.55, lon: -2.63, population: 26_000, note: 'Coal pits and cotton mills.', ships: { coal: 300, merchandise: 30, passengers: 80 }, water: 'canal' },
  { id: 'preston', name: 'Preston', state: 'England', lat: 53.76, lon: -2.7, population: 51_000, port: 'river', note: 'Cotton and the Ribble. Lines run north to Lancaster and west to the new port at Fleetwood.', ships: { merchandise: 90, passengers: 180 } },
  { id: 'fleetwood', name: 'Fleetwood', state: 'England', lat: 53.92, lon: -3.01, population: 3_000, port: 'sea', note: 'A port laid out on the sandhills by Sir Peter Hesketh-Fleetwood. Steamers sail for Ardrossan and Belfast, and the Scotch mails go this way.', ships: { passengers: 90, merchandise: 30 } },
  { id: 'lancaster', name: 'Lancaster', state: 'England', lat: 54.05, lon: -2.8, population: 14_000, note: 'The county town. North of here the West Coast line to Scotland must climb Shap Fell.', ships: { passengers: 60, merchandise: 20 }, water: 'canal' },
  { id: 'kendal', town: true, hilly: true, name: 'Kendal', state: 'England', lat: 54.33, lon: -2.75, population: 11_000, note: 'Woolens and snuff at the edge of the Lakes. Mr. Wordsworth does not want a railway to Windermere.', ships: { merchandise: 25, passengers: 50 } },
  { id: 'carlisle', name: 'Carlisle', state: 'England', lat: 54.89, lon: -2.93, population: 23_000, note: 'The border city. The Newcastle and Carlisle has crossed England to it, and every scheme for Scotland by the west must pass through.', ships: { merchandise: 40, livestock: 60, passengers: 100 } },
  { id: 'selby', name: 'Selby', state: 'England', lat: 53.78, lon: -1.07, population: 5_000, port: 'river', note: 'An Ouse port where the line from Leeds hands its traffic to the line for Hull.', ships: { grain: 30, passengers: 20 } },
  { id: 'hull', name: 'Hull', state: 'England', lat: 53.74, lon: -0.33, population: 67_000, port: 'sea', note: 'The Humber port for the Baltic, Hamburg and the whale fishery.', ships: { merchandise: 260, grain: 60, passengers: 200 }, draws: { coal: 1.5, merchandise: 1 }, water: 'canal' },
  { id: 'york', name: 'York', state: 'England', lat: 53.96, lon: -1.08, population: 29_000, note: 'The minster, the races, and the home of George Hudson, linen draper, twice Lord Mayor and the Railway King. "Mak\' all t\' railways come to York."', ships: { grain: 30, passengers: 200 } },
  { id: 'scarborough', town: true, name: 'Scarborough', state: 'England', lat: 54.28, lon: -0.4, population: 10_000, port: 'sea', note: 'A spa and bathing place on the Yorkshire coast. Mr. Hudson means to fill it with excursionists from York.', ships: { passengers: 120 } },
  { id: 'darlington', name: 'Darlington', state: 'England', lat: 54.52, lon: -1.55, population: 11_000, note: 'The Quaker town where the Stockton and Darlington began the railway age in 1825. The Peases live here.', ships: { merchandise: 30, passengers: 70 } },
  { id: 'auckland', industry: 'coal', name: 'Bishop Auckland', state: 'England', lat: 54.66, lon: -1.68, population: 3_500, note: 'The South Durham coalfield, at the head of the Stockton and Darlington\'s inclines.', ships: { coal: 600, passengers: 20 } },
  { id: 'stockton', name: 'Stockton', state: 'England', lat: 54.57, lon: -1.32, population: 10_000, port: 'river', note: 'The Tees port the first railway was built to serve.', ships: { coal: 80, merchandise: 30, passengers: 50 } },
  { id: 'middlesbrough', name: 'Middlesbrough', state: 'England', lat: 54.58, lon: -1.23, population: 5_500, port: 'sea', note: 'A coal-shipping town laid out by the Peases on a farm at the mouth of the Tees. Five thousand people where there were forty.', ships: { coal: 120, passengers: 30 } },
  { id: 'durham', name: 'Durham', state: 'England', lat: 54.78, lon: -1.57, population: 14_000, industry: 'coal', note: 'The cathedral on its rock above the pits of the Great Northern Coalfield.', ships: { coal: 400, passengers: 70 } },
  { id: 'sunderland', name: 'Sunderland', state: 'England', lat: 54.91, lon: -1.38, population: 53_000, port: 'sea', note: 'Coal staithes and wooden shipyards on the Wear.', ships: { coal: 200, merchandise: 40, passengers: 120 } },
  { id: 'newcastle', name: 'Newcastle', state: 'England', lat: 54.97, lon: -1.61, population: 90_000, port: 'sea', note: 'With Gateshead across the Tyne. Coals to London by the collier brig, glass, chemicals and Mr. Stephenson\'s locomotive works. A line from the south ends at Gateshead, as the Tyne still wants a bridge.', ships: { coal: 500, merchandise: 120, passengers: 260 }, draws: { merchandise: 1 } },
  { id: 'hexham', name: 'Hexham', state: 'England', lat: 54.97, lon: -2.1, population: 6_000, note: 'Gloves and the Abbey, half way across England on the Newcastle and Carlisle.', ships: { passengers: 30, livestock: 20 } },
  { id: 'berwick', town: true, name: 'Berwick', state: 'England', lat: 55.77, lon: -2.0, population: 13_000, port: 'sea', note: 'The last town in England, on the north bank of the Tweed. The East Coast route to Edinburgh must bridge the river here.', ships: { grain: 30, passengers: 50 } },
  // Wales
  { id: 'cardiff', name: 'Cardiff', state: 'Wales', lat: 51.48, lon: -3.18, population: 10_000, port: 'sea', note: 'The Marquess of Bute\'s new dock, where the Taff Vale brings down the iron and coal of the valleys.', ships: { merchandise: 40, passengers: 50 }, draws: { coal: 2 } },
  { id: 'merthyr', hilly: true, industry: 'iron', name: 'Merthyr Tydfil', state: 'Wales', lat: 51.75, lon: -3.38, population: 35_000, note: 'The largest town in Wales and the iron capital of the world, with Dowlais, Cyfarthfa, Penydarren and Plymouth works. The Guests of Dowlais own the Taff Vale.', ships: { coal: 300, merchandise: 60, passengers: 80 } },
  { id: 'swansea', town: true, industry: 'coal', name: 'Swansea', state: 'Wales', lat: 51.62, lon: -3.94, population: 20_000, port: 'sea', note: 'Copper smelting, coal and the Cornish ore barques. A South Wales railway on the broad gauge would come this way.', ships: { coal: 200, merchandise: 60, passengers: 50 } },
  { id: 'bangor', town: true, hilly: true, name: 'Bangor', state: 'Wales', lat: 53.23, lon: -4.13, population: 7_000, note: 'Slate, and the Menai Strait with Telford\'s suspension bridge to Anglesey.', ships: { merchandise: 40, passengers: 40 } },
  { id: 'holyhead', town: true, name: 'Holyhead', state: 'Wales', lat: 53.31, lon: -4.63, population: 4_000, port: 'sea', note: 'The packet station for Dublin and the Irish mail. Whoever builds to it must cross the Menai Strait.', ships: { passengers: 140, livestock: 60 } },
  // Scotland
  { id: 'dumfries', town: true, name: 'Dumfries', state: 'Scotland', lat: 55.07, lon: -3.61, population: 11_000, note: 'The Queen of the South, and Burns\'s town. One way from Carlisle to Glasgow runs through Nithsdale.', ships: { livestock: 50, passengers: 50 } },
  { id: 'glasgow', name: 'Glasgow', state: 'Scotland', lat: 55.86, lon: -4.25, population: 275_000, port: 'sea', note: 'Cotton, iron, shipbuilding on the Clyde and the tobacco lords\' old money. The largest city in Scotland and still growing.', ships: { merchandise: 520, coal: 180, passengers: 720 }, draws: { coal: 2, livestock: 1 } },
  { id: 'paisley', name: 'Paisley', state: 'Scotland', lat: 55.85, lon: -4.42, population: 48_000, note: 'Shawls and thread. The Ayr and Greenock lines share the road from Glasgow as far as here.', ships: { merchandise: 70, passengers: 120 } },
  { id: 'greenock', name: 'Greenock', state: 'Scotland', lat: 55.95, lon: -4.76, population: 36_000, port: 'sea', note: 'Sugar refining and the Clyde steamers.', ships: { merchandise: 60, passengers: 160 } },
  { id: 'ayr', name: 'Ayr', state: 'Scotland', lat: 55.46, lon: -4.63, population: 15_000, port: 'sea', note: 'The county town and its Ayrshire coal, with a branch to Kilmarnock.', ships: { coal: 140, passengers: 70 } },
  { id: 'falkirk', name: 'Falkirk', state: 'Scotland', lat: 56.0, lon: -3.78, population: 9_000, industry: 'iron', note: 'The Carron ironworks and the cattle trysts.', ships: { coal: 80, merchandise: 30, livestock: 40, passengers: 40 } },
  { id: 'edinburgh', name: 'Edinburgh', state: 'Scotland', lat: 55.95, lon: -3.19, population: 166_000, port: 'sea', note: 'With Leith. The capital, the law courts, the banks and the publishers. The Edinburgh and Glasgow ends at Haymarket, and a line south to Berwick is promised.', ships: { merchandise: 230, passengers: 560 }, draws: { coal: 1.5 } },
  { id: 'stirling', town: true, name: 'Stirling', state: 'Scotland', lat: 56.12, lon: -3.94, population: 8_000, note: 'The castle, and the gateway to the Highlands and the north.', ships: { livestock: 30, passengers: 40 } },
  { id: 'perth', town: true, name: 'Perth', state: 'Scotland', lat: 56.4, lon: -3.43, population: 20_000, port: 'river', note: 'The Fair City on the Tay. Every line north to Aberdeen and Inverness must pass it.', ships: { grain: 30, livestock: 40, passengers: 60 } },
  { id: 'dundee', town: true, name: 'Dundee', state: 'Scotland', lat: 56.46, lon: -2.97, population: 63_000, port: 'sea', note: 'Linen and the new jute trade, across the Tay from Fife.', ships: { merchandise: 120, passengers: 120 } },
  // Towns no railway reaches in 1844, for a new company to build to.
  { id: 'windsor', town: true, name: 'Windsor', state: 'England', lat: 51.48, lon: -0.6, population: 9_000, note: 'The Castle and Eton across the river. The Queen will have no railway near it, which only makes the companies want one more.', ships: { passengers: 80, merchandise: 10 } },
  { id: 'guildford', town: true, name: 'Guildford', state: 'England', lat: 51.24, lon: -0.57, population: 4_000, note: 'The county town of Surrey, in the gap of the North Downs on the road to Portsmouth.', ships: { grain: 20, passengers: 30 } },
  { id: 'maidstone', town: true, water: 'river', port: 'river', name: 'Maidstone', state: 'England', lat: 51.27, lon: 0.52, population: 18_000, note: 'Paper mills, hops and the Medway barges. The county town of Kent, passed by on both sides by the South Eastern.', ships: { merchandise: 40, grain: 30, passengers: 80 } },
  { id: 'rochester-kent', town: true, port: 'river', name: 'Rochester', state: 'England', lat: 51.39, lon: 0.5, population: 35_000, note: 'With Chatham and the dockyard on the Medway. The old Dover road crosses the river here.', ships: { merchandise: 40, passengers: 160 } },
  { id: 'gravesend', town: true, port: 'river', name: 'Gravesend', state: 'England', lat: 51.44, lon: 0.37, population: 16_000, note: 'Where the Thames steamers land the day trippers and the river pilots take ship. A railway is to come through the old canal tunnel from Strood.', ships: { passengers: 140, merchandise: 15 } },
  { id: 'margate', town: true, port: 'sea', name: 'Margate', state: 'England', lat: 51.39, lon: 1.39, population: 11_000, note: 'The Londoner\'s sea-bathing place, reached by the hoy and the steam packet.', ships: { passengers: 120 } },
  { id: 'ramsgate', town: true, port: 'sea', name: 'Ramsgate', state: 'England', lat: 51.33, lon: 1.42, population: 12_000, note: 'A harbor of refuge and a watering place on the Isle of Thanet.', ships: { passengers: 100, merchandise: 10 } },
  { id: 'tunbridge-wells', town: true, hilly: true, name: 'Tunbridge Wells', state: 'England', lat: 51.13, lon: 0.26, population: 9_000, note: 'The spa of the Weald, five miles from the South Eastern at Tonbridge.', ships: { passengers: 70 } },
  { id: 'lewes', town: true, name: 'Lewes', state: 'England', lat: 50.87, lon: 0.01, population: 9_000, note: 'The county town of Sussex under the Downs, with the Ouse barges to Newhaven.', ships: { grain: 20, livestock: 20, passengers: 40 } },
  { id: 'chichester', town: true, name: 'Chichester', state: 'England', lat: 50.84, lon: -0.78, population: 8_000, note: 'A cathedral city and corn market on the coast road from Brighton to Portsmouth.', ships: { grain: 40, livestock: 20, passengers: 40 } },
  { id: 'newbury', town: true, water: 'canal', name: 'Newbury', state: 'England', lat: 51.4, lon: -1.32, population: 6_000, note: 'On the Kennet and Avon Canal, with a corn market and the downs all round.', ships: { grain: 40, passengers: 30 } },
  { id: 'trowbridge', town: true, name: 'Trowbridge', state: 'England', lat: 51.32, lon: -2.21, population: 11_000, note: 'The broadcloth town of west Wiltshire, with its mills on the Biss.', ships: { merchandise: 40, passengers: 40 } },
  { id: 'frome', town: true, hilly: true, name: 'Frome', state: 'England', lat: 51.23, lon: -2.32, population: 12_000, note: 'Cloth, and the stone and coal of the Mendips.', ships: { merchandise: 30, coal: 20, passengers: 40 } },
  { id: 'yeovil', town: true, name: 'Yeovil', state: 'England', lat: 50.94, lon: -2.63, population: 7_000, note: 'Gloves for half of England, in the south of Somerset.', ships: { merchandise: 30, passengers: 30 } },
  { id: 'weymouth', town: true, port: 'sea', name: 'Weymouth', state: 'England', lat: 50.61, lon: -2.45, population: 8_000, note: 'King George\'s bathing place, and the packet for the Channel Islands.', ships: { passengers: 80, merchandise: 10 } },
  { id: 'poole', town: true, port: 'sea', name: 'Poole', state: 'England', lat: 50.72, lon: -1.98, population: 8_000, note: 'The great harbor, the Newfoundland trade and the clay of the Purbeck hills.', ships: { merchandise: 40, passengers: 30 } },
  { id: 'barnstaple', town: true, port: 'river', hilly: true, name: 'Barnstaple', state: 'England', lat: 51.08, lon: -4.06, population: 8_000, note: 'The market of north Devon on the Taw, a long way from any line.', ships: { grain: 20, livestock: 30, passengers: 30 } },
  { id: 'truro', town: true, port: 'river', hilly: true, name: 'Truro', state: 'England', lat: 50.26, lon: -5.05, population: 10_000, note: 'The capital of the Cornish mines, where the copper and tin are smelted and sold.', ships: { merchandise: 40, coal: 20, passengers: 30 } },
  { id: 'penzance', town: true, port: 'sea', hilly: true, name: 'Penzance', state: 'England', lat: 50.12, lon: -5.54, population: 9_000, note: 'The farthest town in England. Pilchards, tin and a steam packet to the Scillies.', ships: { merchandise: 20, passengers: 30 } },
  { id: 'falmouth', town: true, port: 'sea', hilly: true, name: 'Falmouth', state: 'England', lat: 50.15, lon: -5.07, population: 5_000, note: 'The Post Office packet station for the Americas and the Peninsula.', ships: { merchandise: 20, passengers: 40 } },
  { id: 'hertford', town: true, water: 'canal', name: 'Hertford', state: 'England', lat: 51.8, lon: -0.08, population: 6_000, note: 'The county town on the Lea, with malt for the London breweries.', ships: { grain: 40, passengers: 30 } },
  { id: 'st-albans', town: true, name: 'St. Albans', state: 'England', lat: 51.75, lon: -0.34, population: 7_000, note: 'The abbey, straw plait, and the old coaching road north from London.', ships: { merchandise: 15, passengers: 40 } },
  { id: 'luton', town: true, name: 'Luton', state: 'England', lat: 51.88, lon: -0.42, population: 7_000, note: 'The straw hat trade, and the plait markets of the Chilterns.', ships: { merchandise: 30, passengers: 30 } },
  { id: 'bedford', town: true, water: 'river', name: 'Bedford', state: 'England', lat: 52.13, lon: -0.47, population: 9_000, note: 'Lace and the Ouse barges. The town wants a line to the London and Birmingham at Bletchley.', ships: { grain: 40, passengers: 40 } },
  { id: 'ely', town: true, water: 'river', name: 'Ely', state: 'England', lat: 52.4, lon: 0.26, population: 7_000, note: 'The cathedral on its island in the Fens, with the barges on the Ouse.', ships: { grain: 50, passengers: 30 } },
  { id: 'kings-lynn', town: true, port: 'sea', name: 'King\'s Lynn', state: 'England', lat: 52.75, lon: 0.4, population: 16_000, note: 'The old port of the Fens and the Ouse, which ships the corn of Norfolk to London and the North.', ships: { grain: 80, merchandise: 30, passengers: 50 } },
  { id: 'bury-st-edmunds', town: true, name: 'Bury St. Edmunds', state: 'England', lat: 52.25, lon: 0.71, population: 12_000, note: 'The abbey ruins and the corn and cattle of west Suffolk.', ships: { grain: 50, livestock: 30, passengers: 40 } },
  { id: 'lowestoft', town: true, port: 'sea', name: 'Lowestoft', state: 'England', lat: 52.48, lon: 1.75, population: 5_000, note: 'A fishing town on the easternmost point of England. Mr. Peto means to make it a great port.', ships: { merchandise: 10, passengers: 20 } },
  { id: 'newport-wales', town: true, port: 'sea', name: 'Newport', state: 'Wales', lat: 51.59, lon: -3.0, population: 13_000, note: 'The Monmouthshire canal port for the coal and iron of the western valleys, where the Chartists marched in 1839.', ships: { merchandise: 40, passengers: 40 } },
  { id: 'boston-lincs', town: true, port: 'river', name: 'Boston', state: 'England', lat: 52.98, lon: -0.03, population: 13_000, note: 'The port of the Lincolnshire fens on the Witham, under its great church tower.', ships: { grain: 70, livestock: 20, passengers: 40 } },
  { id: 'grimsby', town: true, port: 'sea', name: 'Grimsby', state: 'England', lat: 53.57, lon: -0.08, population: 4_000, note: 'A decayed old port on the Humber. Whoever brings a railway and a dock might make it the first fishing port in the kingdom.', ships: { merchandise: 10, passengers: 10 } },
  { id: 'grantham', town: true, water: 'canal', name: 'Grantham', state: 'England', lat: 52.91, lon: -0.64, population: 9_000, note: 'On the Great North Road, where any direct line from London to York would come.', ships: { grain: 40, passengers: 40 } },
  { id: 'newark-notts', town: true, water: 'river', name: 'Newark', state: 'England', lat: 53.08, lon: -0.81, population: 10_000, note: 'Malt, beer and the castle on the Trent, on the Great North Road.', ships: { grain: 40, merchandise: 20, passengers: 40 } },
  { id: 'doncaster', town: true, water: 'river', name: 'Doncaster', state: 'England', lat: 53.52, lon: -1.13, population: 11_000, note: 'The St. Leger, the corn market, and the Great North Road. Every direct line to York wants to come through it.', ships: { grain: 40, coal: 20, passengers: 60 } },
  { id: 'stamford-lincs', town: true, name: 'Stamford', state: 'England', lat: 52.65, lon: -0.48, population: 7_000, note: 'A stone town on the Great North Road. The Marquess of Exeter will not let a railway near Burghley.', ships: { grain: 30, passengers: 40 } },
  { id: 'monmouth', town: true, port: 'river', name: 'Monmouth', state: 'Wales', lat: 51.81, lon: -2.72, population: 5_000, note: 'The county town on the Wye, where the Chartist leaders were tried, with iron and tinplate works up the valleys.', ships: { merchandise: 20, livestock: 20, passengers: 20 } },
  { id: 'kidderminster', town: true, water: 'canal', name: 'Kidderminster', state: 'England', lat: 52.39, lon: -2.25, population: 15_000, note: 'Carpets, woven on the Stour.', ships: { merchandise: 50, passengers: 40 } },
  { id: 'leamington', town: true, name: 'Leamington', state: 'England', lat: 52.29, lon: -1.53, population: 13_000, note: 'The Royal Spa, new and genteel, beside old Warwick.', ships: { passengers: 70 } },
  { id: 'banbury', town: true, water: 'canal', name: 'Banbury', state: 'England', lat: 52.06, lon: -1.34, population: 7_000, note: 'Cakes, plush and the Oxford Canal, half way from Oxford to Birmingham.', ships: { grain: 30, merchandise: 15, passengers: 30 } },
  { id: 'hereford', town: true, name: 'Hereford', state: 'England', lat: 52.06, lon: -2.72, population: 11_000, note: 'Cider, cattle and the cathedral, in a county that has never seen a railway.', ships: { livestock: 40, grain: 30, passengers: 40 } },
  { id: 'whitby', town: true, port: 'sea', hilly: true, name: 'Whitby', state: 'England', lat: 54.49, lon: -0.61, population: 10_000, note: 'Jet, whaling ships and the Abbey on the cliff. A horse railway runs inland to Pickering.', ships: { merchandise: 20, passengers: 30 } },
  { id: 'dunfermline', town: true, industry: 'coal', name: 'Dunfermline', state: 'Scotland', lat: 56.07, lon: -3.46, population: 13_000, note: 'Damask linen and the Fife coalfield, across the Forth from Edinburgh.', ships: { coal: 80, merchandise: 30, passengers: 40 } },
  { id: 'wrexham', town: true, industry: 'coal', name: 'Wrexham', state: 'Wales', lat: 53.05, lon: -2.99, population: 6_000, note: 'Coal, iron and the Denbighshire collieries, on the way from Chester to Shrewsbury.', ships: { coal: 100, passengers: 30 } },
  { id: 'kirkcaldy', town: true, port: 'sea', name: 'Kirkcaldy', state: 'Scotland', lat: 56.11, lon: -3.16, population: 10_000, note: 'The Lang Toun of Fife, with linen, floorcloth and the harbor.', ships: { merchandise: 30, coal: 40, passengers: 40 } },
  { id: 'carmarthen', town: true, port: 'river', name: 'Carmarthen', state: 'Wales', lat: 51.86, lon: -4.31, population: 10_000, note: 'The largest town of west Wales, where the Rebecca rioters broke the turnpike gates.', ships: { livestock: 40, passengers: 30 } },
  { id: 'hawick', town: true, hilly: true, name: 'Hawick', state: 'Scotland', lat: 55.42, lon: -2.79, population: 7_000, note: 'Stockings and tweeds on the Teviot, in the Border hills.', ships: { merchandise: 30, passengers: 20 } },
  { id: 'llanelly', town: true, port: 'sea', industry: 'coal', name: 'Llanelly', state: 'Wales', lat: 51.68, lon: -4.16, population: 9_000, note: 'Copper and tinplate works and a little coal railway to the valleys.', ships: { coal: 100, merchandise: 30, passengers: 20 } },
  { id: 'kilmarnock', town: true, industry: 'coal', name: 'Kilmarnock', state: 'Scotland', lat: 55.61, lon: -4.5, population: 19_000, note: 'Carpets, bonnets and Johnnie Walker\'s grocery, with coal under the town. An old wagonway runs to Troon.', ships: { coal: 120, merchandise: 40, passengers: 60 } },
  { id: 'kelso', town: true, name: 'Kelso', state: 'Scotland', lat: 55.6, lon: -2.43, population: 5_000, note: 'A handsome market town on the Tweed, among the best farms in Scotland.', ships: { grain: 40, livestock: 40, passengers: 20 } },
];

/**
 * British towns sat close together and sent their goods short distances, and
 * the lines cost two or three times as much a mile as an American road. The
 * traffic is scaled so that a company's takings stand to its capital as they
 * did in the forties: the best lines grossed about an eighth of their capital
 * a year and paid eight or ten per cent.
 */
export const TRAFFIC = 0.3;
/** The towns added to the map later (britishMoreTowns.ts), as they were in 1844, three years past the census of 1841. */
const more: City[] = BRITISH_MORE_TOWNS.map((row) => rowTown(row, ([c41, c51]) => c41 + ((c51 - c41) * 3) / 10));
const cities: City[] = [...listed, ...more].map((c) => (c.ships ? { ...c, ships: Object.fromEntries(Object.entries(c.ships).map(([k, v]) => [k, Math.round((v ?? 0) * TRAFFIC)])) } : c));


const barons: Baron[] = [
  {
    id: 'hudson', name: 'George Hudson', born: 1800, color: '#8c1d2a', cash: 450_000, leaves: 1849, leavesMonth: 4,
    leavesText: 'George Hudson resigns the chair of the Eastern Counties and then of every other line. A committee of shareholders has found dividends paid out of capital, shares sold to his companies at his own price, and money in his accounts that was never his. The Railway King falls in a month.',
    blurb: 'A York linen draper who came into a great-uncle\'s fortune, put it into the York and North Midland, and has just made the Midland out of three warring companies. Chairman of more railways than any man alive, and he means to have more.',
    aims: {
      aggression: 0.7, raiding: 0.9, building: 0.9, pooling: 0.5,
      targets: ['great-north-england', 'newcastle-darlington', 'birmingham-gloucester', 'bristol-gloucester', 'hull-selby', 'brandling', 'eastern-counties', 'manchester-leeds'],
      plans: [['york-north-midland', 'york', 'scarborough'], ['newcastle-darlington', 'newcastle', 'berwick'], ['midland', 'nottingham', 'lincoln'], ['york-north-midland', 'leeds', 'bradford']],
      summary: 'Wants every line from London to Edinburgh to run through York and pay him. Buys a rival when he cannot beat it, and pays his dividends from whatever money is to hand.',
    },
  },
  {
    id: 'glyn', name: 'George Carr Glyn', born: 1797, color: '#1747a6', cash: 600_000,
    blurb: 'Banker of Lombard Street, of Glyn, Halifax, Mills and Company, and chairman of the London and Birmingham since it opened. Half the railway companies in England keep their accounts at his bank.',
    aims: {
      aggression: 0.3, raiding: 0.5, building: 0.5, pooling: 0.9,
      targets: ['grand-junction', 'manchester-birmingham', 'liverpool-manchester', 'north-union'],
      plans: [['london-birmingham', 'rugby', 'stafford'], ['london-birmingham', 'london', 'northampton']],
      summary: 'Wants one great company from London to Liverpool and Manchester, made by treaty rather than war, and a line to the North that does not depend on Mr. Hudson.',
    },
  },
  {
    id: 'moss', name: 'John Moss', born: 1782, color: '#2f8fd8', cash: 350_000,
    blurb: 'A Liverpool banker and the leader of the Liverpool party, the merchants who built the Liverpool and Manchester and the Grand Junction. Chairman of the Grand Junction, a hard bargainer and no friend of Euston Square.',
    aims: {
      aggression: 0.6, raiding: 0.6, building: 0.5, pooling: 0.6,
      targets: ['liverpool-manchester', 'north-union', 'lancaster-preston', 'chester-birkenhead', 'manchester-birmingham'],
      plans: [['grand-junction', 'crewe', 'stoke']],
      summary: 'Wants the Liverpool interest to rule the lines of the North West, and will play London against Manchester to keep it.',
    },
  },
  {
    id: 'russell', name: 'Charles Russell', born: 1786, color: '#21862f', cash: 250_000,
    blurb: 'Member for Reading and chairman of the Great Western. With his engineer Mr. Brunel and his secretary Mr. Saunders he believes the broad gauge is the finest railway in the world, and means to carry it to Birmingham, Wales and the Mersey.',
    aims: {
      aggression: 0.8, raiding: 0.5, building: 0.9, pooling: 0.3,
      targets: ['bristol-exeter', 'bristol-gloucester'],
      plans: [['great-western', 'oxford', 'birmingham'], ['great-western', 'swindon', 'gloucester'], ['bristol-exeter', 'exeter', 'plymouth'], ['great-western', 'gloucester', 'cardiff']],
      summary: 'Carries the broad gauge into every district he can reach before Parliament makes him stop, and treats the narrow gauge as an enemy.',
    },
  },
  {
    id: 'chaplin', name: 'William Chaplin', born: 1787, color: '#d08a00', cash: 400_000,
    blurb: 'Once the greatest coach proprietor in England, with sixty coaches and two thousand horses out of the Swan with Two Necks. He sold them when the railways came and bought into the South Western, which he now chairs.',
    aims: {
      aggression: 0.5, raiding: 0.3, building: 0.7, pooling: 0.6,
      plans: [['south-western', 'basingstoke', 'salisbury'], ['south-western', 'southampton', 'portsmouth'], ['south-western', 'southampton', 'dorchester']],
      summary: 'Keeps the broad gauge out of the South and carries the South Western west to Salisbury and Exeter.',
    },
  },
  {
    id: 'pease', name: 'Joseph Pease', born: 1799, color: '#0b8f8a', cash: 300_000,
    blurb: 'The Quaker son of Edward Pease, who built the Stockton and Darlington. The first Quaker in Parliament, the founder of Middlesbrough and the owner of a great many collieries.',
    aims: {
      aggression: 0.2, raiding: 0.2, building: 0.4, pooling: 0.9,
      summary: 'Keeps the coal moving to the Tees on fair terms, and would rather sell to Mr. Hudson than fight him.',
    },
  },
  {
    id: 'peto', name: 'Samuel Morton Peto', born: 1809, color: '#7a3db0', cash: 350_000,
    blurb: 'A Baptist building contractor who put up Nelson\'s Column and is putting up the Houses of Parliament. Now he builds railways in East Anglia, and takes his pay in their shares.',
    aims: {
      aggression: 0.3, raiding: 0.4, building: 1, pooling: 0.6,
      targets: ['eastern-counties'],
      plans: [['yarmouth-norwich', 'norwich', 'cambridge'], ['yarmouth-norwich', 'colchester', 'ipswich']],
      summary: 'Builds lines through Norfolk and Suffolk and wants them joined to London on terms that suit the contractor.',
    },
  },
  {
    id: 'denison', name: 'Edmund Denison', born: 1787, arrives: 1845, color: '#232323', cash: 300_000,
    blurb: 'Member for the West Riding and a Doncaster landowner. He will lead the London and York, a direct line through Peterborough that would leave Mr. Hudson\'s roundabout route through Derby to wither.',
    aims: {
      aggression: 0.8, raiding: 0.2, building: 1, pooling: 0.2,
      summary: 'Wants a straight line from London to York and will fight Mr. Hudson for it in every committee room at Westminster.',
    },
  },
];

const lines1844: Railroad[] = [
  // The North Western lines
  {
    id: 'london-birmingham', name: 'London and Birmingham Railway', short: 'London & Birmingham', gauge: 'standard', chartered: 1833,
    control: 'George Carr Glyn and a London board of bankers', baron: 'glyn', stock: 6.4 * M, bonds: 2.2 * M, insiders: 0.12, condition: 0.9, costFactor: 0.92, localFactor: 1.6,
    segments: [
      { from: 'london', to: 'rugby', miles: 83, double: true },
      { from: 'rugby', to: 'coventry', miles: 11, double: true },
      { from: 'coventry', to: 'birmingham', miles: 18, double: true },
    ],
    blurb: 'Robert Stephenson\'s line from Euston Square, the finest engineering of its day and the most valuable railway in the world. Ten percent, every half year.',
  },
  {
    id: 'grand-junction', name: 'Grand Junction Railway', short: 'Grand Junction', gauge: 'standard', chartered: 1833,
    control: 'John Moss and the Liverpool party, with Captain Mark Huish as manager', baron: 'moss', stock: 2.9 * M, bonds: 0.8 * M, insiders: 0.16, condition: 0.85, costFactor: 0.9, localFactor: 1.4,
    segments: [
      { from: 'birmingham', to: 'wolverhampton', miles: 14, double: true },
      { from: 'wolverhampton', to: 'stafford', miles: 16, double: true },
      { from: 'stafford', to: 'crewe', miles: 24, double: true },
      { from: 'crewe', to: 'newton', miles: 24, double: true },
      { from: 'crewe', to: 'chester', miles: 21 },
    ],
    blurb: 'The first trunk railway, from Birmingham to the Liverpool and Manchester at Newton. Cheaply built by Joseph Locke and run hard by Captain Huish.',
  },
  {
    id: 'liverpool-manchester', name: 'Liverpool and Manchester Railway', short: 'Liverpool & Manchester', gauge: 'standard', chartered: 1826,
    control: 'Charles Lawrence and the Liverpool party', baron: 'moss', stock: 1.5 * M, bonds: 0.6 * M, insiders: 0.14, condition: 0.75, localFactor: 1.8,
    segments: [
      { from: 'liverpool', to: 'newton', miles: 15, double: true },
      { from: 'newton', to: 'manchester', miles: 16, double: true },
    ],
    blurb: 'The first railway of the modern kind, opened in 1830 behind the Rocket. Thirty-one miles of the busiest track in the world.',
  },
  {
    id: 'north-union', name: 'North Union Railway', short: 'North Union', gauge: 'standard', chartered: 1834,
    control: 'A Wigan and Preston board', stock: 0.9 * M, bonds: 0.35 * M, insiders: 0.1, condition: 0.7,
    segments: [
      { from: 'newton', to: 'wigan', miles: 7, double: true },
      { from: 'wigan', to: 'preston', miles: 15, double: true },
      // The Bolton and Preston, joined to it this year, comes in at Euxton.
      { from: 'bolton', to: 'preston', miles: 20, stops: ['Chorley'], via: [[-2.62, 53.65]] },
    ],
    blurb: 'Carries the coal of Wigan and the traffic for the North beyond Preston. The Grand Junction and the Liverpool and Manchester each want to lease it.',
  },
  {
    id: 'manchester-bolton', name: 'Manchester and Bolton Railway', short: 'Manchester & Bolton', gauge: 'standard', chartered: 1831,
    control: 'The canal company it was made from, the Manchester, Bolton and Bury', stock: 0.6 * M, bonds: 0.2 * M, insiders: 0.12, condition: 0.7,
    segments: [{ from: 'manchester', to: 'bolton', miles: 10, double: true }],
    blurb: 'A canal company that built a railway along its own towpath to save itself. Ten miles of spinning towns, and every bale for Bolton goes over it.',
  },
  {
    id: 'lancaster-preston', name: 'Lancaster and Preston Junction Railway', short: 'Lancaster & Preston', gauge: 'standard', chartered: 1837,
    control: 'A quarrelsome Lancaster board, at law with the canal company that leases it', stock: 0.3 * M, bonds: 0.12 * M, insiders: 0.1, condition: 0.6,
    segments: [{ from: 'preston', to: 'lancaster', miles: 20 }],
    blurb: 'Twenty miles of single line, leased to the Lancaster Canal, whose trains and the railway\'s own collide by contract. The first leg of any West Coast route to Scotland.',
  },
  {
    id: 'preston-wyre', name: 'Preston and Wyre Railway', short: 'Preston & Wyre', gauge: 'standard', chartered: 1835,
    control: 'Sir Peter Hesketh-Fleetwood', stock: 0.4 * M, bonds: 0.25 * M, insiders: 0.25, condition: 0.6,
    segments: [{ from: 'preston', to: 'fleetwood', miles: 20 }],
    blurb: 'Built to make a port of Fleetwood. The Scotch mail and the Belfast steamers keep it alive, and the founder\'s fortune is nearly gone into it.',
  },
  {
    id: 'manchester-birmingham', name: 'Manchester and Birmingham Railway', short: 'Manchester & Birmingham', gauge: 'standard', chartered: 1837,
    control: 'A Manchester board', stock: 2.1 * M, bonds: 0.7 * M, insiders: 0.08, condition: 0.8, localFactor: 1.3,
    segments: [
      { from: 'manchester', to: 'stockport', miles: 6, double: true },
      { from: 'stockport', to: 'crewe', miles: 25, double: true },
    ],
    blurb: 'Meant for Birmingham, it reached only as far as Crewe, where it hands its trains to the Grand Junction on the Grand Junction\'s terms.',
  },
  {
    id: 'chester-birkenhead', name: 'Chester and Birkenhead Railway', short: 'Chester & Birkenhead', gauge: 'standard', chartered: 1837,
    control: 'A Birkenhead board', stock: 0.5 * M, bonds: 0.25 * M, insiders: 0.1, condition: 0.6,
    segments: [{ from: 'chester', to: 'birkenhead', miles: 15 }],
    blurb: 'Joins Chester to the ferries across the Mersey. A pawn between Liverpool and London.',
  },
  // The Midland and the North East
  {
    id: 'midland', name: 'Midland Railway', short: 'Midland', gauge: 'standard', chartered: 1844,
    control: 'George Hudson, chairman of the three companies it was made from', baron: 'hudson', stock: 5.2 * M, bonds: 2.0 * M, insiders: 0.14, condition: 0.75, localFactor: 1.2,
    segments: [
      { from: 'derby', to: 'chesterfield', miles: 24, double: true },
      // The North Midland kept to the Rother valley and left Sheffield to the old Sheffield and Rotherham line.
      { from: 'chesterfield', to: 'rotherham', miles: 13, double: true, whole: [['chesterfield', 'sheffield']] },
      { from: 'sheffield', to: 'normanton', miles: 25, double: true },
      { from: 'normanton', to: 'leeds', miles: 10, double: true },
      { from: 'derby', to: 'nottingham', miles: 16, double: true },
      { from: 'derby', to: 'leicester', miles: 29 },
      { from: 'leicester', to: 'rugby', miles: 20 },
      { from: 'derby', to: 'birmingham', miles: 41 },
    ],
    blurb: 'The North Midland, the Midland Counties and the Birmingham and Derby Junction, which spent five years cutting each other\'s fares, joined by Mr. Hudson into the largest railway company in the kingdom.',
  },
  {
    id: 'york-north-midland', name: 'York and North Midland Railway', short: 'York & North Midland', gauge: 'standard', chartered: 1836,
    control: 'George Hudson, its founder and chairman', baron: 'hudson', stock: 1.3 * M, bonds: 0.5 * M, insiders: 0.25, condition: 0.75,
    segments: [
      { from: 'york', to: 'normanton', miles: 24, double: true },
      { from: 'leeds', to: 'selby', miles: 20 },
    ],
    blurb: 'Hudson\'s first railway, and the hinge of his empire, York\'s line to London by the Midland. It leases the old Leeds and Selby.',
  },
  {
    id: 'hull-selby', name: 'Hull and Selby Railway', short: 'Hull & Selby', gauge: 'standard', chartered: 1836,
    control: 'A Hull board', stock: 0.7 * M, bonds: 0.25 * M, insiders: 0.1, condition: 0.7,
    segments: [{ from: 'selby', to: 'hull', miles: 31, double: true }],
    blurb: 'Carries the West Riding\'s trade down to the Humber. Hull merchants own it and Mr. Hudson wants to lease it.',
  },
  {
    id: 'great-north-england', name: 'Great North of England Railway', short: 'Great North of England', gauge: 'standard', chartered: 1836,
    control: 'A board of Darlington Quakers and York men', stock: 1.3 * M, bonds: 0.5 * M, insiders: 0.1, condition: 0.75,
    segments: [{ from: 'york', to: 'darlington', miles: 44, double: true }],
    blurb: 'Built for the coal trade and carrying the East Coast passengers instead. The line Mr. Hudson needs to reach Newcastle.',
  },
  {
    id: 'newcastle-darlington', name: 'Newcastle and Darlington Junction Railway', short: 'Newcastle & Darlington', gauge: 'standard', chartered: 1842,
    control: 'George Hudson', baron: 'hudson', stock: 0.6 * M, bonds: 0.35 * M, insiders: 0.3, condition: 0.75,
    segments: [
      { from: 'darlington', to: 'durham', miles: 19, opened: 1844.45 },
      { from: 'durham', to: 'newcastle', miles: 18, opened: 1844.45 },
    ],
    blurb: 'Hudson\'s link to Gateshead, opening in June 1844, made partly of old colliery lines. With it a man can go from London to the Tyne by rail in a day.',
  },
  {
    id: 'brandling', name: 'Brandling Junction Railway', short: 'Brandling Junction', gauge: 'standard', chartered: 1836,
    control: 'The Brandling brothers and a Gateshead board', stock: 0.35 * M, bonds: 0.2 * M, insiders: 0.15, condition: 0.6,
    segments: [{ from: 'newcastle', to: 'sunderland', miles: 12 }],
    blurb: 'Gateshead to Sunderland and South Shields, for coal and the Wear.',
  },
  {
    id: 'stockton-darlington', name: 'Stockton and Darlington Railway', short: 'Stockton & Darlington', gauge: 'standard', chartered: 1821,
    control: 'Joseph Pease and the Quaker families of Darlington', baron: 'pease', stock: 0.6 * M, bonds: 0.3 * M, insiders: 0.3, condition: 0.7, costFactor: 0.9,
    segments: [
      { from: 'auckland', to: 'darlington', miles: 12 },
      { from: 'darlington', to: 'stockton', miles: 12, double: true },
      { from: 'stockton', to: 'middlesbrough', miles: 4, double: true },
    ],
    blurb: 'The first public railway to use steam, opened in 1825 to carry coal to the Tees. It still pays fifteen percent on the coal.',
  },
  {
    id: 'newcastle-carlisle', name: 'Newcastle and Carlisle Railway', short: 'Newcastle & Carlisle', gauge: 'standard', chartered: 1829,
    control: 'A Newcastle board of coal owners', stock: 0.9 * M, bonds: 0.45 * M, insiders: 0.12, condition: 0.7,
    segments: [
      { from: 'newcastle', to: 'hexham', miles: 21 },
      { from: 'hexham', to: 'carlisle', miles: 39 },
    ],
    blurb: 'The first line across England, from the Tyne to the Solway. Its trains run on the right-hand track, as the coaches did.',
  },
  {
    id: 'manchester-leeds', name: 'Manchester and Leeds Railway', short: 'Manchester & Leeds', gauge: 'standard', chartered: 1836,
    control: 'A Manchester board', stock: 3.0 * M, bonds: 1.1 * M, insiders: 0.08, condition: 0.8, costFactor: 1.08, localFactor: 1.5,
    segments: [
      { from: 'manchester', to: 'rochdale', miles: 11, double: true },
      { from: 'rochdale', to: 'todmorden', miles: 9, double: true },
      { from: 'todmorden', to: 'halifax', miles: 12, double: true },
      { from: 'halifax', to: 'wakefield', miles: 15, double: true },
      { from: 'wakefield', to: 'normanton', miles: 4, double: true },
    ],
    blurb: 'George Stephenson\'s line over the Pennines through the Summit tunnel, a mile and a half long. It reaches Leeds over Mr. Hudson\'s rails from Normanton.',
  },
  // The broad gauge
  {
    id: 'great-western', name: 'Great Western Railway', short: 'Great Western', gauge: 'broad', chartered: 1835,
    control: 'Charles Russell as chairman and I. K. Brunel as engineer', baron: 'russell', stock: 6.6 * M, bonds: 2.4 * M, insiders: 0.1, condition: 0.9, costFactor: 0.95, localFactor: 1.4,
    segments: [
      { from: 'london', to: 'reading', miles: 36, double: true },
      { from: 'reading', to: 'swindon', miles: 41, double: true },
      { from: 'swindon', to: 'bath', miles: 30, double: true },
      { from: 'bath', to: 'bristol', miles: 12, double: true },
      { from: 'reading', to: 'oxford', miles: 27, opened: 1844.45 },
    ],
    blurb: 'Brunel\'s billiard table from Paddington to Bristol, on a gauge of seven feet and a quarter inch. The fastest trains in the world, and the only ones that cannot swap a wagon with any other railway in England.',
  },
  {
    id: 'bristol-exeter', name: 'Bristol and Exeter Railway', short: 'Bristol & Exeter', gauge: 'broad', chartered: 1836,
    control: 'Leased to the Great Western, which works its trains', baron: 'russell', stock: 2.0 * M, bonds: 0.7 * M, insiders: 0.08, condition: 0.8,
    segments: [
      { from: 'bristol', to: 'taunton', miles: 44, double: true },
      { from: 'taunton', to: 'exeter', miles: 31, opened: 1844.4 },
    ],
    blurb: 'The broad gauge carried on to Exeter, which it reaches in May 1844. Its own board means to work it themselves when the lease runs out.',
  },
  {
    id: 'bristol-gloucester', name: 'Bristol and Gloucester Railway', short: 'Bristol & Gloucester', gauge: 'broad', chartered: 1839,
    control: 'A Bristol board', stock: 0.8 * M, bonds: 0.4 * M, insiders: 0.1, condition: 0.85,
    segments: [{ from: 'bristol', to: 'gloucester', miles: 37, opened: 1844.5 }],
    blurb: 'Laid on the broad gauge to please the Great Western, opening in July 1844. At Gloucester it meets the narrow gauge from Birmingham, and nothing can pass from one to the other.',
  },
  {
    id: 'birmingham-gloucester', name: 'Birmingham and Gloucester Railway', short: 'Birmingham & Gloucester', gauge: 'standard', chartered: 1836,
    control: 'A Birmingham board of Quaker merchants', stock: 1.6 * M, bonds: 0.65 * M, insiders: 0.1, condition: 0.7, costFactor: 1.15,
    segments: [
      { from: 'birmingham', to: 'cheltenham', miles: 45 },
      { from: 'cheltenham', to: 'gloucester', miles: 7 },
    ],
    blurb: 'Climbs the Lickey incline at one in thirty-seven behind American engines. The narrow gauge\'s door to Bristol and the South West, if anyone will take it.',
  },
  // The South
  {
    id: 'south-western', name: 'London and South Western Railway', short: 'South Western', gauge: 'standard', chartered: 1834,
    control: 'William Chaplin, chairman', baron: 'chaplin', stock: 2.6 * M, bonds: 0.8 * M, insiders: 0.12, condition: 0.8, localFactor: 1.2,
    segments: [
      { from: 'london', to: 'basingstoke', miles: 47, double: true },
      { from: 'basingstoke', to: 'winchester', miles: 18, double: true },
      { from: 'winchester', to: 'southampton', miles: 12, double: true },
    ],
    blurb: 'Joseph Locke\'s line from Nine Elms to Southampton, opened in 1840, with a branch to Gosport for the ferry to Portsmouth. A sound line in thin country.',
  },
  {
    id: 'london-brighton', name: 'London and Brighton Railway', short: 'London & Brighton', gauge: 'standard', chartered: 1837,
    control: 'A London board, with the Croydon company\'s men among them', stock: 2.7 * M, bonds: 0.9 * M, insiders: 0.08, condition: 0.85, localFactor: 1.3,
    segments: [
      { from: 'london', to: 'redhill', miles: 22, double: true },
      { from: 'redhill', to: 'brighton', miles: 29, double: true },
    ],
    blurb: 'John Rastrick\'s line through the Downs, with the Balcombe tunnel and the Ouse viaduct. The South Eastern runs to London over half its length and quarrels over every toll.',
  },
  {
    id: 'south-eastern', name: 'South Eastern Railway', short: 'South Eastern', gauge: 'standard', chartered: 1836,
    control: 'A London board', stock: 3.1 * M, bonds: 0.9 * M, insiders: 0.08, condition: 0.85,
    segments: [
      { from: 'redhill', to: 'tonbridge', miles: 20, double: true },
      { from: 'tonbridge', to: 'ashford', miles: 26, double: true },
      { from: 'ashford', to: 'folkestone', miles: 15, double: true },
      { from: 'folkestone', to: 'dover', miles: 7, double: true, opened: 1844.1 },
    ],
    blurb: 'The line to Dover and the Continent, dead straight across the Weald and blasted through the cliffs. It owns no way of its own into London.',
  },
  {
    id: 'eastern-counties', name: 'Eastern Counties Railway', short: 'Eastern Counties', gauge: 'standard', chartered: 1836,
    control: 'A London board of disappointed shareholders', stock: 3.4 * M, bonds: 1.3 * M, insiders: 0.06, condition: 0.55, costFactor: 1.12,
    segments: [
      { from: 'london', to: 'chelmsford', miles: 30, double: true },
      { from: 'chelmsford', to: 'colchester', miles: 21 },
      { from: 'london', to: 'stortford', miles: 32 },
    ],
    blurb: 'Meant for Norwich and Yarmouth, it spent its money getting to Colchester. Built on a five-foot gauge and being relaid to the standard this year. Leases the Northern and Eastern towards Cambridge. The worst-run railway in England, its passengers say.',
  },
  {
    id: 'yarmouth-norwich', name: 'Yarmouth and Norwich Railway', short: 'Yarmouth & Norwich', gauge: 'standard', chartered: 1842,
    control: 'Samuel Morton Peto and the Stephensons\' friends', baron: 'peto', stock: 0.2 * M, bonds: 0.07 * M, insiders: 0.3, condition: 0.9,
    segments: [{ from: 'norwich', to: 'yarmouth', miles: 20, opened: 1844.4 }],
    blurb: 'A little line built cheaply and quickly, opening in May 1844, the first in Norfolk. The telegraph runs beside it.',
  },
  // Wales and Scotland
  {
    id: 'taff-vale', name: 'Taff Vale Railway', short: 'Taff Vale', gauge: 'standard', chartered: 1836,
    control: 'Sir John Guest of Dowlais and the ironmasters', stock: 0.45 * M, bonds: 0.2 * M, insiders: 0.25, condition: 0.7,
    segments: [{ from: 'merthyr', to: 'cardiff', miles: 24 }],
    blurb: 'Brunel\'s narrow-gauge line down the valley from the ironworks to the Bute dock.',
  },
  {
    id: 'edinburgh-glasgow', name: 'Edinburgh and Glasgow Railway', short: 'Edinburgh & Glasgow', gauge: 'standard', chartered: 1838,
    control: 'John Leadbetter and a Glasgow board', stock: 1.6 * M, bonds: 0.7 * M, insiders: 0.1, condition: 0.85, localFactor: 1.2,
    segments: [
      { from: 'edinburgh', to: 'falkirk', miles: 23, double: true },
      { from: 'falkirk', to: 'glasgow', miles: 23, double: true },
    ],
    blurb: 'Level and straight between the two cities, opened in 1842. The Sabbatarians on its board will not run a train on Sunday.',
  },
  {
    id: 'glasgow-ayr', name: 'Glasgow, Paisley, Kilmarnock and Ayr Railway', short: 'Glasgow & Ayr', gauge: 'standard', chartered: 1837,
    control: 'A Glasgow and Ayrshire board', stock: 0.9 * M, bonds: 0.3 * M, insiders: 0.1, condition: 0.75,
    segments: [
      { from: 'glasgow', to: 'paisley', miles: 7, double: true },
      { from: 'paisley', to: 'ayr', miles: 33 },
    ],
    blurb: 'Coal and coast traffic through Ayrshire. It looks south to Dumfries and Carlisle for a way into England.',
  },
  {
    id: 'glasgow-greenock', name: 'Glasgow, Paisley and Greenock Railway', short: 'Glasgow & Greenock', gauge: 'standard', chartered: 1837,
    control: 'A Greenock board', stock: 0.65 * M, bonds: 0.2 * M, insiders: 0.1, condition: 0.75,
    segments: [{ from: 'paisley', to: 'greenock', miles: 15 }],
    blurb: 'Runs down the Clyde to the steamer quays, sharing the line to Paisley with the Ayr company.',
  },
];

export const railwayMania1844: RailScenario = {
  id: 'railway-mania-1844',
  name: 'The Railway Mania',
  region: 'Great Britain',
  startYear: 1844,
  endYear: 1848,
  startingCash: 250_000,
  currency: '£',
  opening: 'Money is cheap, the good lines pay ten percent, and Parliament has never been asked for so many railways.',
  cities: [...cities, ...edgeTownsOf('railway-mania-1844')],
  edgeLines: edgeLinesOf('railway-mania-1844'),
  railroads: lines1844,
  barons,
  sourceNote: 'Routes and mileages follow the lines as they stood in 1844. Capital, in pounds, is approximate, chosen to show each company\'s size against the others.',
};
