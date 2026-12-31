import type { Baron, City, Railroad, RailScenario, Segment } from '../types';
import { londonCities } from './londonStops';
import { britishTowns } from './britishTowns';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// The Railway Interest: Great Britain, 1848 to 1914.
//
// The Mania is over. Nine thousand miles have been sanctioned and four
// thousand built, the money ran out in October, and every company in the
// country is calling on shareholders who cannot pay. Hudson has a year left.
// After him come the men who make the great companies: Huish and Moon,
// Denison, Gooch, Allport, Watkin, Forbes. A hundred directors sit in
// Parliament and call themselves the railway interest. It ends in August
// 1914, when the government takes over every line in an afternoon.
//
// Money is in pounds sterling. Mileages are close to the lines as they ran.
// Capital is approximate, chosen to show each company's size against the
// others. The lines and companies still to come are in britishCalendar.ts.

const M = 1_000_000;

type Leg = [from: string, to: string, miles: number, more?: Partial<Segment>];
const DOUBLE = { double: true };
const legs = (...list: Leg[]): Segment[] => list.map(([from, to, miles, more]) => ({ from, to, miles, ...more }));

type Road = Omit<Railroad, 'gauge'> & Partial<Pick<Railroad, 'gauge'>>;

const NORTH_WEST: Road[] = [
  {
    id: 'london-north-western', name: 'London and North Western Railway', short: 'North Western', chartered: 1846,
    control: 'George Carr Glyn in the chair and Captain Mark Huish in the office', baron: 'huish', stock: 14 * M, bonds: 6 * M, insiders: 0.08, condition: 0.85, costFactor: 0.92, localFactor: 1.4,
    segments: legs(
      ['london', 'wolverton', 52, DOUBLE], ['wolverton', 'rugby', 30, DOUBLE], ['rugby', 'coventry', 11, DOUBLE], ['coventry', 'birmingham', 18, DOUBLE],
      ['birmingham', 'wolverhampton', 14, DOUBLE], ['wolverhampton', 'stafford', 16, DOUBLE], ['rugby', 'stafford', 51, DOUBLE], ['stafford', 'crewe', 24, DOUBLE],
      ['crewe', 'warrington', 24, DOUBLE], ['warrington', 'newton', 5, DOUBLE], ['liverpool', 'newton', 15, DOUBLE], ['newton', 'manchester', 16, DOUBLE],
      ['newton', 'wigan', 7, DOUBLE], ['wigan', 'preston', 15, DOUBLE], ['newton', 'bolton', 12], ['crewe', 'chester', 21, DOUBLE],
      ['manchester', 'stockport', 6, DOUBLE], ['stockport', 'crewe', 25, DOUBLE], ['stockport', 'macclesfield', 12],
      ['wolverton', 'northampton', 15], ['northampton', 'peterborough', 43], ['wolverton', 'bedford', 20], ['coventry', 'leamington', 10],
    ),
    blurb: 'The London and Birmingham, the Grand Junction, the Liverpool and Manchester and the rest, joined in 1846. It is the largest joint stock company in the world. Captain Huish runs it by treaty where he can and by siege where he cannot.',
  },
  {
    id: 'lancaster-carlisle', name: 'Lancaster and Carlisle Railway', short: 'Lancaster & Carlisle', chartered: 1844,
    control: 'E. W. Hasell and a Westmorland board, worked by the North Western', stock: 1.6 * M, bonds: 0.6 * M, insiders: 0.12, condition: 0.9,
    segments: legs(['preston', 'lancaster', 21], ['lancaster', 'kendal', 21, DOUBLE], ['kendal', 'carlisle', 50, DOUBLE]),
    blurb: 'Joseph Locke took it straight over Shap Fell to save the cost of a tunnel. Every train between London and Glasgow will climb it, and pay.',
  },
  {
    id: 'chester-holyhead', name: 'Chester and Holyhead Railway', short: 'Chester & Holyhead', chartered: 1844,
    control: 'A London board, half of it nominated by the North Western', stock: 2.4 * M, bonds: 0.9 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'For the Irish mail. The coast line is nearly done, and the Dee bridge has already fallen down once. The Menai Strait has still to be crossed by a railway inside an iron tube.',
  },
  {
    id: 'birkenhead-lancashire', name: 'Birkenhead, Lancashire and Cheshire Junction Railway', short: 'Birkenhead', chartered: 1846,
    control: 'A Birkenhead board', stock: 0.9 * M, bonds: 0.45 * M, insiders: 0.12, condition: 0.6, costFactor: 0.85, localFactor: 1.6,
    segments: legs(['chester', 'birkenhead', 15, DOUBLE]),
    blurb: 'Chester to the Mersey ferries, with an Act to go on to Warrington. It is small, poor and obstinate, and it lies across the door of Liverpool. Captain Huish has plans for it, and so has Paddington.',
  },
  {
    id: 'shrewsbury-chester', name: 'Shrewsbury and Chester Railway', short: 'Shrewsbury & Chester', chartered: 1846,
    control: 'William Ormsby-Gore and a Shropshire board', stock: 0.8 * M, bonds: 0.3 * M, insiders: 0.15, condition: 0.9, localFactor: 1.3, costFactor: 0.85,
    segments: legs(['chester', 'wrexham', 12]),
    blurb: 'Built for the coal of Ruabon and now building for Birmingham. With the Shrewsbury and Birmingham it makes a second line to the Mersey, and the North Western does not care for second lines.',
  },
  {
    id: 'shrewsbury-birmingham', name: 'Shrewsbury and Birmingham Railway', short: 'Shrewsbury & Birmingham', chartered: 1846,
    control: 'A Wolverhampton board', stock: 0.8 * M, bonds: 0.3 * M, insiders: 0.12, condition: 1, segments: [],
    blurb: 'From Shrewsbury to Wolverhampton by the Coalbrookdale ironworks. How it is to get into Birmingham is a matter on which the North Western has lawyers.',
  },
  {
    id: 'shrewsbury-hereford', name: 'Shrewsbury and Hereford Railway', short: 'Shrewsbury & Hereford', chartered: 1846,
    control: 'A Border board of squires', stock: 0.5 * M, bonds: 0.16 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'An Act, a seal and a list of subscribers. It would join the iron of South Wales to the North, if anyone would dig the first sod.',
  },
  {
    id: 'north-staffordshire', name: 'North Staffordshire Railway', short: 'North Staffordshire', chartered: 1846,
    control: 'John Lewis Ricardo and the Potteries', stock: 3 * M, bonds: 1 * M, insiders: 0.12, condition: 1, segments: [],
    blurb: 'The Knotty, which will tie the Potteries to Stafford, Crewe, Derby and Macclesfield. It is hemmed in on every side by the North Western and will not be bought by it.',
  },
  {
    id: 'lancashire-yorkshire', name: 'Lancashire and Yorkshire Railway', short: 'Lancashire & Yorkshire', chartered: 1847,
    control: 'Henry Houldsworth and a Manchester board', stock: 7.5 * M, bonds: 2.6 * M, insiders: 0.06, condition: 0.7, costFactor: 1.08, localFactor: 1.5,
    segments: legs(
      ['manchester', 'rochdale', 11, DOUBLE], ['rochdale', 'todmorden', 9, DOUBLE], ['todmorden', 'halifax', 12, DOUBLE], ['halifax', 'wakefield', 15, DOUBLE], ['wakefield', 'normanton', 4, DOUBLE],
      ['manchester', 'bolton', 11, DOUBLE], ['bolton', 'preston', 20], ['manchester', 'oldham', 7], ['huddersfield', 'wakefield', 13],
    ),
    blurb: 'The Manchester and Leeds with a grander name and a great many unfinished branches. It has the best traffic in England and the worst carriages.',
  },
  {
    id: 'preston-wyre', name: 'Preston and Wyre Railway', short: 'Preston & Wyre', chartered: 1835,
    control: 'Sir Peter Hesketh-Fleetwood\'s creditors', stock: 0.5 * M, bonds: 0.25 * M, insiders: 0.1, condition: 0.55,
    segments: legs(['preston', 'fleetwood', 20], ['preston', 'blackpool', 18]),
    blurb: 'Built to make a port of Fleetwood. The port has lost its steamers, and the branch to Blackpool that nobody thought much of is full every Sunday.',
  },
  {
    id: 'east-lancashire', name: 'East Lancashire Railway', short: 'East Lancashire', chartered: 1844,
    control: 'The mill owners of Bury', stock: 2.4 * M, bonds: 0.8 * M, insiders: 0.15, condition: 0.85, localFactor: 1.3,
    segments: legs(['manchester', 'bury', 10, DOUBLE], ['blackburn', 'preston', 12]),
    blurb: 'Built by cotton men who were tired of the Lancashire and Yorkshire. The two companies share a station, and have been known to block it with engines.',
  },
  {
    id: 'blackburn', name: 'Bolton, Blackburn, Clitheroe and West Yorkshire Junction Railway', short: 'Blackburn', chartered: 1845,
    control: 'A Blackburn board', stock: 0.7 * M, bonds: 0.25 * M, insiders: 0.12, condition: 1, segments: [],
    blurb: 'Fourteen miles over the moors from Bolton to Blackburn, and the longest name in Bradshaw.',
  },
  {
    id: 'st-helens', name: 'St. Helens Canal and Railway', short: 'St. Helens', chartered: 1845,
    control: 'The glass and chemical makers of St. Helens', stock: 0.35 * M, bonds: 0.12 * M, insiders: 0.3, condition: 0.6, costFactor: 0.75, localFactor: 1.6,
    segments: legs(['st-helens', 'newton', 5]),
    blurb: 'Coal, salt cake and sand, with an old canal and the inclined planes of 1833.',
  },
  {
    id: 'furness', name: 'Furness Railway', short: 'Furness', chartered: 1844,
    control: 'The Earl of Burlington and the Duke of Buccleuch', stock: 0.35 * M, bonds: 0.1 * M, insiders: 0.4, condition: 1, segments: [],
    blurb: 'A few miles of mineral line from the iron mines to Barrow pier, touching no other railway. Its engines came by sea. Mr. Ramsden looks after them.',
  },
  {
    id: 'whitehaven-junction', name: 'Whitehaven Junction Railway', short: 'Whitehaven Junction', chartered: 1844,
    control: 'The Earl of Lonsdale', stock: 0.18 * M, bonds: 0.05 * M, insiders: 0.35, condition: 0.85,
    segments: legs(['whitehaven', 'maryport', 14]),
    blurb: 'A line along the beach, and now and then under it.',
  },
  {
    id: 'maryport-carlisle', name: 'Maryport and Carlisle Railway', short: 'Maryport & Carlisle', chartered: 1837,
    control: 'The coal owners of west Cumberland', stock: 0.35 * M, bonds: 0.12 * M, insiders: 0.25, condition: 0.7,
    segments: legs(['maryport', 'carlisle', 28]),
    blurb: 'George Stephenson\'s coal line to the Solway. It is small, slow and never misses a dividend for long.',
  },
];

const NORTH_EAST: Road[] = [
  {
    id: 'midland', name: 'Midland Railway', short: 'Midland', chartered: 1844,
    control: 'George Hudson, chairman', baron: 'hudson', stock: 9.5 * M, bonds: 4 * M, insiders: 0.08, condition: 0.75, localFactor: 1.2,
    segments: legs(
      ['derby', 'chesterfield', 24, DOUBLE], ['chesterfield', 'rotherham', 13, { ...DOUBLE, whole: [['chesterfield', 'sheffield']] }], ['sheffield', 'normanton', 25, DOUBLE], ['normanton', 'leeds', 10, DOUBLE],
      ['derby', 'nottingham', 16, DOUBLE], ['derby', 'leicester', 29, DOUBLE], ['leicester', 'rugby', 20, DOUBLE], ['derby', 'burton', 11, DOUBLE], ['burton', 'birmingham', 30, DOUBLE],
      ['nottingham', 'newark-notts', 17], ['newark-notts', 'lincoln', 16], ['stamford-lincs', 'peterborough', 12], ['leeds', 'bradford', 14, DOUBLE], ['bradford', 'skipton', 18],
      ['birmingham', 'cheltenham', 45, DOUBLE], ['cheltenham', 'gloucester', 7, DOUBLE],
    ),
    blurb: 'Derby, and everything Mr. Hudson has been able to join to it. It carries the coal of the Midlands and the traffic of the North, for as long as there is no other way from London to York.',
  },
  {
    id: 'bristol-gloucester', name: 'Bristol and Gloucester Railway', short: 'Bristol & Gloucester', gauge: 'broad', chartered: 1839,
    control: 'Leased by the Midland', baron: 'hudson', stock: 0.8 * M, bonds: 0.4 * M, insiders: 0.4, condition: 0.75,
    segments: legs(['bristol', 'gloucester', 37, DOUBLE]),
    blurb: 'A broad gauge line that belongs to a narrow gauge company. The Midland snapped it up in 1845 while the Great Western was haggling over the price.',
  },
  {
    id: 'york-newcastle-berwick', name: 'York, Newcastle and Berwick Railway', short: 'York, Newcastle & Berwick', chartered: 1847,
    control: 'George Hudson, chairman', baron: 'hudson', stock: 6.5 * M, bonds: 2.8 * M, insiders: 0.1, condition: 0.8, localFactor: 1.2,
    segments: legs(
      ['york', 'darlington', 44, DOUBLE], ['darlington', 'durham', 19, DOUBLE], ['durham', 'newcastle', 18, DOUBLE], ['newcastle', 'berwick', 63, DOUBLE],
      ['newcastle', 'sunderland', 12, DOUBLE], ['sunderland', 'hartlepool', 21],
    ),
    blurb: 'Mr. Hudson\'s road to Scotland. The bridges over the Tyne and the Tweed are still building, and so, the auditors might find, are the accounts.',
  },
  {
    id: 'york-north-midland', name: 'York and North Midland Railway', short: 'York & North Midland', chartered: 1836,
    control: 'George Hudson, its founder and chairman', baron: 'hudson', stock: 4.2 * M, bonds: 1.8 * M, insiders: 0.12, condition: 0.75,
    segments: legs(['york', 'normanton', 24, DOUBLE], ['leeds', 'selby', 20, DOUBLE], ['selby', 'hull', 31, DOUBLE], ['york', 'scarborough', 42, DOUBLE], ['york', 'whitby', 57], ['hull', 'bridlington', 31], ['bridlington', 'scarborough', 22]),
    blurb: 'Hudson\'s first railway, and still ten percent. A good deal of it is branches to the seaside that carry a great many people in August.',
  },
  {
    id: 'leeds-thirsk', name: 'Leeds and Thirsk Railway', short: 'Leeds & Thirsk', chartered: 1845,
    control: 'Henry Cowper Marshall and the Leeds flax spinners', stock: 1.6 * M, bonds: 0.6 * M, insiders: 0.15, condition: 1, segments: [],
    blurb: 'Leeds money, for a line north that is not Mr. Hudson\'s. There are two miles of tunnel at Bramhope with the water coming in.',
  },
  {
    id: 'stockton-darlington', name: 'Stockton and Darlington Railway', short: 'Stockton & Darlington', chartered: 1821,
    control: 'Joseph Pease and the Quaker families of Darlington', baron: 'pease', stock: 0.9 * M, bonds: 0.5 * M, insiders: 0.35, condition: 0.7, costFactor: 0.75, localFactor: 1.4,
    segments: legs(['auckland', 'darlington', 12, DOUBLE], ['darlington', 'stockton', 12, DOUBLE], ['stockton', 'middlesbrough', 4, DOUBLE]),
    blurb: 'The first public railway to use steam. It is still a family business, and the family is still in coal.',
  },
  {
    id: 'stockton-hartlepool', name: 'Stockton and Hartlepool Railway', short: 'Stockton & Hartlepool', chartered: 1838,
    control: 'Ralph Ward Jackson', stock: 0.4 * M, bonds: 0.25 * M, insiders: 0.3, condition: 0.65, costFactor: 0.75, localFactor: 1.5,
    segments: legs(['stockton', 'hartlepool', 13]),
    blurb: 'Mr. Ward Jackson, a Stockton solicitor, quarreled with the docks at Hartlepool and is building a rival set, and a town to go with them.',
  },
  {
    id: 'newcastle-carlisle', name: 'Newcastle and Carlisle Railway', short: 'Newcastle & Carlisle', chartered: 1829,
    control: 'A Newcastle board of coal owners', stock: 1.1 * M, bonds: 0.5 * M, insiders: 0.12, condition: 0.7,
    segments: legs(['newcastle', 'hexham', 21, DOUBLE], ['hexham', 'carlisle', 39, DOUBLE]),
    blurb: 'The first line across England, from the Tyne to the Solway. Its trains run on the right-hand track, as the coaches did.',
  },
  {
    id: 'manchester-sheffield', name: 'Manchester, Sheffield and Lincolnshire Railway', short: 'Sheffield', chartered: 1847,
    control: 'The Earl of Yarborough, chairman', stock: 5 * M, bonds: 2 * M, insiders: 0.08, condition: 0.75, costFactor: 1, localFactor: 1.4,
    segments: legs(['manchester', 'sheffield', 41, DOUBLE]),
    blurb: 'Through the Pennines at Woodhead by a tunnel that killed a man for every hundred yards, and now on across Lincolnshire to Grimsby. The shareholders have been told that the dock will pay.',
  },
  {
    id: 'south-yorkshire', name: 'South Yorkshire, Doncaster and Goole Railway', short: 'South Yorkshire', chartered: 1847,
    control: 'The Dun Navigation', stock: 0.75 * M, bonds: 0.25 * M, insiders: 0.25, condition: 1, segments: [],
    blurb: 'Canal owners who have seen what is coming. They mean to carry Barnsley coal on rails to whichever trunk line pays the most for it.',
  },
  {
    id: 'great-northern', name: 'Great Northern Railway', short: 'Great Northern', chartered: 1846,
    control: 'Edmund Denison, chairman', baron: 'denison', stock: 5.6 * M, bonds: 1.8 * M, insiders: 0.12, condition: 1, segments: [], localFactor: 1.1,
    blurb: 'It cost half a million pounds to get the Act and there is not yet a mile open. It means to go straight from London to York, by the way the coaches went, in spite of Mr. Hudson.',
  },
];

const EAST_AND_SOUTH: Road[] = [
  {
    id: 'eastern-counties', name: 'Eastern Counties Railway', short: 'Eastern Counties', chartered: 1836,
    control: 'George Hudson, called in by despairing shareholders', baron: 'hudson', stock: 7.6 * M, bonds: 3 * M, insiders: 0.06, condition: 0.5, costFactor: 1.12,
    segments: legs(
      ['london', 'chelmsford', 30, DOUBLE], ['chelmsford', 'colchester', 21, DOUBLE], ['london', 'stortford', 32, DOUBLE], ['stortford', 'cambridge', 25, DOUBLE], ['cambridge', 'ely', 15, DOUBLE],
      ['ely', 'peterborough', 30, DOUBLE], ['london', 'hertford', 24],
    ),
    blurb: 'The worst railway in England. Mr. Hudson was made chairman in 1845 to work a miracle, and the dividend went up at once. Nobody has asked how.',
  },
  {
    id: 'norfolk', name: 'Norfolk Railway', short: 'Norfolk', chartered: 1845,
    control: 'Samuel Morton Peto', baron: 'peto', stock: 1.5 * M, bonds: 0.6 * M, insiders: 0.2, condition: 0.85,
    segments: legs(['norwich', 'ely', 54], ['norwich', 'yarmouth', 20], ['norwich', 'lowestoft', 24]),
    blurb: 'Mr. Peto built it, sits on its board, and owns the harbor at the end of it.',
  },
  {
    id: 'eastern-union', name: 'Eastern Union Railway', short: 'Eastern Union', chartered: 1844,
    control: 'John Chevallier Cobbold and the Ipswich men', stock: 1.4 * M, bonds: 0.6 * M, insiders: 0.2, condition: 0.85,
    segments: legs(['colchester', 'ipswich', 17], ['ipswich', 'bury-st-edmunds', 27]),
    blurb: 'Ipswich got tired of waiting for the Eastern Counties and built its own. It is going on to Norwich, out of spite and other people\'s money.',
  },
  {
    id: 'east-anglian', name: 'East Anglian Railways', short: 'East Anglian', chartered: 1847,
    control: 'A Lynn board', stock: 0.85 * M, bonds: 0.4 * M, insiders: 0.1, condition: 0.7, costFactor: 0.95,
    segments: legs(['kings-lynn', 'ely', 26]),
    blurb: 'Lynn and Ely, with branches to places that did not want them. The bailiffs have already been put in once.',
  },
  {
    id: 'south-eastern', name: 'South Eastern Railway', short: 'South Eastern', chartered: 1836,
    control: 'James MacGregor, chairman', stock: 6.5 * M, bonds: 2 * M, insiders: 0.06, condition: 0.8,
    segments: legs(
      ['redhill', 'tonbridge', 20, DOUBLE], ['tonbridge', 'ashford', 26, DOUBLE], ['ashford', 'folkestone', 15, DOUBLE], ['folkestone', 'dover', 7, DOUBLE], ['ashford', 'canterbury', 14, DOUBLE],
      ['canterbury', 'ramsgate', 16, DOUBLE], ['ramsgate', 'margate', 5], ['tonbridge', 'maidstone', 15], ['tonbridge', 'tunbridge-wells', 5], ['gravesend', 'rochester-kent', 8],
    ),
    blurb: 'All Kent and the road to Paris, by way of Reigate. It enters London on the Brighton\'s rails and is building a line of its own through Greenwich and Gravesend.',
  },
  {
    id: 'london-brighton', name: 'London, Brighton and South Coast Railway', short: 'Brighton', chartered: 1846,
    control: 'A divided board and a tired chairman', stock: 5.2 * M, bonds: 1.6 * M, insiders: 0.06, condition: 0.8, localFactor: 1.4,
    segments: legs(['london', 'redhill', 22, DOUBLE], ['redhill', 'brighton', 29, DOUBLE], ['brighton', 'lewes', 8, DOUBLE], ['lewes', 'hastings', 26], ['lewes', 'newhaven', 6], ['brighton', 'chichester', 28, DOUBLE], ['chichester', 'portsmouth', 17]),
    blurb: 'The Brighton and the Croydon, joined, with the coast from Hastings to Portsmouth. It carries hardly anything but people, and carries a great many of those.',
  },
  {
    id: 'south-western', name: 'London and South Western Railway', short: 'South Western', chartered: 1834,
    control: 'William Chaplin, chairman', baron: 'chaplin', stock: 5.6 * M, bonds: 1.8 * M, insiders: 0.09, condition: 0.8, localFactor: 1.2,
    segments: legs(
      ['london', 'basingstoke', 47, DOUBLE], ['basingstoke', 'winchester', 18, DOUBLE], ['winchester', 'southampton', 12, DOUBLE], ['southampton', 'salisbury', 28], ['southampton', 'poole', 34], ['poole', 'dorchester', 24],
      ['london', 'guildford', 30, DOUBLE],
    ),
    blurb: 'It will move its terminus from Nine Elms to Waterloo this summer. It holds Acts for the whole of the West of England, and is wondering how to break it to the shareholders.',
  },
];

const BROAD_GAUGE: Road[] = [
  {
    id: 'great-western', name: 'Great Western Railway', short: 'Great Western', gauge: 'broad', chartered: 1835,
    control: 'Charles Russell as chairman and I. K. Brunel as engineer', baron: 'russell', stock: 8.8 * M, bonds: 3.8 * M, insiders: 0.08, condition: 0.9, costFactor: 0.95, localFactor: 1.4,
    segments: legs(
      ['london', 'reading', 36, DOUBLE], ['reading', 'swindon', 41, DOUBLE], ['swindon', 'bath', 30, DOUBLE], ['bath', 'bristol', 12, DOUBLE], ['reading', 'oxford', 27, DOUBLE],
      ['swindon', 'gloucester', 37, DOUBLE], ['reading', 'newbury', 17, DOUBLE],
    ),
    blurb: 'Seven feet and a quarter inch between the rails and the fastest trains in the world. Parliament has decided that no more of the country shall have them, with exceptions, and Mr. Saunders is making a list of the exceptions.',
  },
  {
    id: 'bristol-exeter', name: 'Bristol and Exeter Railway', short: 'Bristol & Exeter', gauge: 'broad', chartered: 1836,
    control: 'James Buller and a Bristol board, with the line leased to the Great Western until next year', stock: 2.4 * M, bonds: 0.9 * M, insiders: 0.1, condition: 0.8,
    segments: legs(['bristol', 'taunton', 44, DOUBLE], ['taunton', 'exeter', 31, DOUBLE]),
    blurb: 'It means to have its own engines when the lease runs out, and Mr. Gooch does not think much of the idea.',
  },
  {
    id: 'south-devon', name: 'South Devon Railway', short: 'South Devon', gauge: 'broad', chartered: 1844,
    control: 'Thomas Gill of Tavistock, who still believes in the atmosphere', stock: 1.3 * M, bonds: 0.5 * M, insiders: 0.12, condition: 0.7, costFactor: 0.95, localFactor: 1.3,
    segments: legs(['exeter', 'newton-abbot', 20]),
    blurb: 'Mr. Brunel laid fifteen inches of iron pipe beside it and drew the trains along by suction. The leather valve has cracked in the frost, and the rats are said to like the tallow.',
  },
  {
    id: 'cornwall', name: 'Cornwall Railway', short: 'Cornwall', gauge: 'broad', chartered: 1846,
    control: 'The Earl of Falmouth\'s friends and the mine captains', stock: 1.2 * M, bonds: 0.4 * M, insiders: 0.15, condition: 1, segments: [],
    blurb: 'Fifty miles of valleys, each at right angles to the line, with the Tamar at the beginning. Mr. Brunel says it can all be done in timber.',
  },
  {
    id: 'west-cornwall', name: 'West Cornwall Railway', short: 'West Cornwall', gauge: 'standard', chartered: 1846,
    control: 'A Penzance board', stock: 0.35 * M, bonds: 0.1 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'It has bought the old mine tramway at Hayle, and is to join Truro to Penzance. It cannot afford the broad gauge.',
  },
  {
    id: 'south-wales', name: 'South Wales Railway', short: 'South Wales', gauge: 'broad', chartered: 1845,
    control: 'The Great Western\'s nominees and the Welsh landowners', stock: 4 * M, bonds: 1.2 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'For the iron, the coal and the Waterford packets, from the Severn to the far end of Pembrokeshire. There were to be people on the other side of the Irish Sea to meet it, but that was before the famine.',
  },
  {
    id: 'oxford-worcester', name: 'Oxford, Worcester and Wolverhampton Railway', short: 'Oxford & Worcester', gauge: 'broad', chartered: 1845,
    control: 'Francis Rufford, a Stourbridge banker', stock: 2.4 * M, bonds: 0.7 * M, insiders: 0.12, condition: 1, segments: [], costFactor: 1.15,
    blurb: 'The Old Worse and Worse. Its money is spent, its works are stopped, its banker is not as sound as he looks, and it has not settled what gauge it will be when it is finished.',
  },
];

const WALES: Road[] = [
  {
    id: 'newport-hereford', name: 'Newport, Abergavenny and Hereford Railway', short: 'Newport & Hereford', chartered: 1846,
    control: 'A Monmouthshire board', stock: 0.6 * M, bonds: 0.2 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'An Act to carry iron north by the narrow gauge. The shareholders have been asked for five pounds and are thinking it over.',
  },
  {
    id: 'taff-vale', name: 'Taff Vale Railway', short: 'Taff Vale', chartered: 1836,
    control: 'The ironmasters of Merthyr', stock: 0.75 * M, bonds: 0.3 * M, insiders: 0.25, condition: 0.7, costFactor: 0.9,
    segments: legs(['merthyr', 'pontypridd', 12, DOUBLE], ['pontypridd', 'cardiff', 12, DOUBLE]),
    blurb: 'Coal comes down the hill by its own weight, and the empty trucks go back up. Nothing in Wales pays better.',
  },
];

const SCOTLAND: Road[] = [
  {
    id: 'caledonian', name: 'Caledonian Railway', short: 'Caledonian', chartered: 1845,
    control: 'J. J. Hope Johnstone of Annandale, chairman', stock: 4 * M, bonds: 1.8 * M, insiders: 0.08, condition: 0.95,
    segments: legs(
      ['carlisle', 'carstairs', 73, { double: true, opened: 1848.12 }], ['carstairs', 'edinburgh', 27, { double: true, opened: 1848.12 }], ['carstairs', 'motherwell', 16, { double: true, opened: 1848.12 }], ['motherwell', 'glasgow', 13, { double: true, opened: 1848.12 }],
      ['paisley', 'greenock', 15, DOUBLE],
    ),
    blurb: 'Over Beattock to Glasgow and Edinburgh, opening through in February. It has guaranteed the dividend of nearly every small railway in Lanarkshire, and will be asked for the money.',
  },
  {
    id: 'glasgow-ayr', name: 'Glasgow, Paisley, Kilmarnock and Ayr Railway', short: 'Glasgow & Ayr', chartered: 1837,
    control: 'James McCall and an Ayrshire board', stock: 1.7 * M, bonds: 0.7 * M, insiders: 0.1, condition: 0.75,
    segments: legs(['glasgow', 'paisley', 7, DOUBLE], ['paisley', 'ayr', 33, DOUBLE], ['paisley', 'kilmarnock', 27]),
    blurb: 'Coal and the Clyde coast. It lost the race to Carlisle to the Caledonian, and has not yet admitted it.',
  },
  {
    id: 'glasgow-dumfries', name: 'Glasgow, Dumfries and Carlisle Railway', short: 'Glasgow & Dumfries', chartered: 1846,
    control: 'A Nithsdale board, tied to the Ayr company', stock: 1.3 * M, bonds: 0.4 * M, insiders: 0.15, condition: 1, segments: [],
    blurb: 'The rest of the Nithsdale route, by Burns\'s country instead of over the hills. It is thirty miles longer than the Caledonian and a good deal easier to climb.',
  },
  {
    id: 'edinburgh-glasgow', name: 'Edinburgh and Glasgow Railway', short: 'Edinburgh & Glasgow', chartered: 1838,
    control: 'A Glasgow board that will not run on Sundays', stock: 2.6 * M, bonds: 1.1 * M, insiders: 0.08, condition: 0.85, localFactor: 1.2,
    segments: legs(['edinburgh', 'falkirk', 23, DOUBLE], ['falkirk', 'glasgow', 23, DOUBLE]),
    blurb: 'Level and straight between the two cities. In February the Caledonian will be able to offer the same journey, and fares will not be what they were.',
  },
  {
    id: 'north-british', name: 'North British Railway', short: 'North British', chartered: 1844,
    control: 'John Learmonth and an Edinburgh board', stock: 2.8 * M, bonds: 1.2 * M, insiders: 0.08, condition: 0.6, costFactor: 0.95, localFactor: 1.2,
    segments: legs(['edinburgh', 'berwick', 57, DOUBLE]),
    blurb: 'Edinburgh to the Tweed, built in such a hurry that the bridges went in the first flood. It is pushing a second line up through the Border hills toward Hawick.',
  },
  {
    id: 'edinburgh-northern', name: 'Edinburgh and Northern Railway', short: 'Edinburgh & Northern', chartered: 1845,
    control: 'A Fife board, with Thomas Bouch as manager', stock: 1.6 * M, bonds: 0.6 * M, insiders: 0.12, condition: 0.85, costFactor: 0.9, localFactor: 1.3,
    segments: legs(['edinburgh', 'kirkcaldy', 16, { via: [[-3.23, 55.98], [-3.23, 56.06]] }]),
    blurb: 'Fife, with a ferry at each end. Passengers for Dundee cross the Forth, take the train and cross the Tay, and are generally sick twice.',
  },
  {
    id: 'scottish-central', name: 'Scottish Central Railway', short: 'Scottish Central', chartered: 1845,
    control: 'A Perth board', stock: 1.6 * M, bonds: 0.55 * M, insiders: 0.12, condition: 1, segments: [],
    blurb: 'From the Edinburgh and Glasgow through Stirling to Perth, nearly ready to open. The Caledonian and the Edinburgh and Glasgow have each offered to marry it.',
  },
  {
    id: 'scottish-midland', name: 'Scottish Midland Junction Railway', short: 'Scottish Midland', chartered: 1845,
    control: 'Lord Duncan and the lairds of Strathmore', stock: 0.55 * M, bonds: 0.2 * M, insiders: 0.2, condition: 1, segments: [],
    blurb: 'Perth to Forfar, up the wide valley of Strathmore. It is the middle link of a chain, and depends on the other links.',
  },
  {
    id: 'dundee-perth', name: 'Dundee and Perth and Aberdeen Railway Junction', short: 'Dundee & Perth', chartered: 1845,
    control: 'The Dundee linen merchants', stock: 0.55 * M, bonds: 0.25 * M, insiders: 0.15, condition: 0.75,
    segments: legs(['dundee', 'perth', 21], ['dundee', 'arbroath', 17]),
    blurb: 'The Carse of Gowrie line, with the old Arbroath railway on lease.',
  },
  {
    id: 'aberdeen', name: 'Aberdeen Railway', short: 'Aberdeen', chartered: 1845,
    control: 'An Aberdeen board that is running out of patience and money', stock: 1.4 * M, bonds: 0.5 * M, insiders: 0.12, condition: 0.9, localFactor: 1.3, costFactor: 0.9,
    segments: legs(['arbroath', 'forfar', 15]),
    blurb: 'It is to bring the granite city into the railway world. It has the Arbroath and Forfar on lease, a viaduct that fell down in 1846, and forty miles still to build.',
  },
  {
    id: 'great-north-scotland', name: 'Great North of Scotland Railway', short: 'Great North', chartered: 1846,
    control: 'Sir James Elphinstone and an Aberdeen board', stock: 1.1 * M, bonds: 0.3 * M, insiders: 0.15, condition: 1, segments: [],
    blurb: 'An Act for a hundred and thirty-eight miles from Aberdeen to Inverness. It has no money, no track and a very fine name.',
  },
  {
    id: 'north-western-little', name: 'North Western Railway', short: 'Little North Western', chartered: 1846,
    control: 'A Skipton and Settle board', stock: 1.1 * M, bonds: 0.3 * M, insiders: 0.12, condition: 1, segments: [],
    blurb: 'It has nothing to do with the great North Western, which is why everyone calls it the Little one. It is to run from Skipton to Lancaster, and a branch from Ingleton might one day get the Midland to Scotland.',
  },
];

// A company with nothing built has nothing to borrow on. Its debentures come with its track.
const railroads: Railroad[] = [...NORTH_WEST, ...NORTH_EAST, ...EAST_AND_SOUTH, ...BROAD_GAUGE, ...WALES, ...SCOTLAND].map((r) => ({ gauge: 'standard', ...r, bonds: r.segments.length ? r.bonds : 0 }));

const barons: Baron[] = [
  {
    id: 'hudson', name: 'George Hudson', born: 1800, color: '#8c1d2a', cash: 350_000, leaves: 1849, leavesMonth: 4,
    leavesText: 'George Hudson is not in the chair at the Midland\'s meeting, nor at the Eastern Counties\'. He has written to say that he resigns. Four committees of shareholders are at work, and each has found the same things, dividends paid out of capital, shares sold to his own companies at his own price, and figures altered in his own hand. The Railway King falls in a month. He will live for years in France, to be out of reach of the bailiffs, and the poor of Sunderland will go on voting for him.',
    blurb: 'A York linen draper and the Railway King, chairman of a quarter of the railways in England. The dividends have been coming down since the autumn, and he has begun to be asked questions he does not care for.',
    aims: {
      aggression: 0.6, raiding: 0.3, building: 0.6, pooling: 0.6,
      targets: ['leeds-thirsk', 'newcastle-carlisle', 'north-british'],
      plans: [['york-north-midland', 'york', 'hull']],
      summary: 'Wants the dividends kept up until the good times come back, and does not much mind how.',
    },
  },
  {
    id: 'ellis', name: 'John Ellis', born: 1789, arrives: 1849, arrivesMonth: 5, heirOf: 'hudson', color: '#a8324a', cash: 120_000, heir: 'allport', leaves: 1858, leavesMonth: 2,
    leavesText: 'John Ellis gives up the chair of the Midland. He found it cheated and nearly bankrupt, and leaves it honest and paying. He came to it a Leicestershire Quaker farmer and goes back to being one. James Allport is general manager and has the running of the company.',
    takesOver: [
      { railroad: 'midland', from: 'board', year: 1849, month: 5, text: 'The Midland elects John Ellis of Leicester to Mr. Hudson\'s chair. He is a Quaker and a farmer, and was one of the deputies who bought the Bristol line for the company over dinner. He has started by reading the accounts.' },
      { railroad: 'bristol-gloucester', from: 'board', year: 1849, month: 5, text: 'The lease of the Bristol and Gloucester goes with the Midland\'s chair to Mr. Ellis.' },
    ],
    blurb: 'A Leicestershire Quaker who farms, burns lime and speaks plainly. He takes the Midland\'s chair when Hudson falls.',
    aims: {
      aggression: 0.3, raiding: 0.2, building: 0.4, pooling: 0.7,
      targets: ['north-western-little', 'north-staffordshire'],
      plans: [['midland', 'leicester', 'burton']],
      summary: 'Wants honest books and a dividend that has been earned, and then a way to London.',
    },
  },
  {
    id: 'allport', name: 'James Allport', born: 1811, heirOf: 'ellis', arrives: 1858, arrivesMonth: 2, color: '#a8324a', cash: 220_000, heir: 'thompson', leaves: 1880, leavesMonth: 2,
    leavesText: 'James Allport retires as manager of the Midland. He gave the poor man a cushion to sit on, the first railwayman to think of it, and drove the Midland to London, Manchester and Carlisle over everybody\'s objections.',
    blurb: 'Manager of the Midland, a Birmingham man, handsome, restless and never satisfied with the map. He once worked for Hudson and learned from it.',
    aims: {
      aggression: 0.7, raiding: 0.5, building: 0.95, pooling: 0.4,
      targets: ['north-western-little', 'manchester-sheffield', 'north-staffordshire', 'furness'],
      plans: [['midland', 'leicester', 'bedford'], ['midland', 'bedford', 'hitchin'], ['midland', 'derby', 'buxton'], ['midland', 'buxton', 'manchester'], ['midland', 'skipton', 'carlisle']],
      summary: 'Means the Midland to have its own rails to London, Manchester and Scotland, and to stop asking anybody\'s leave.',
    },
  },
  {
    id: 'thompson', name: 'Matthew William Thompson', born: 1820, heirOf: 'allport', arrives: 1880, arrivesMonth: 2, color: '#a8324a', cash: 300_000, heir: 'paget', leaves: 1890, leavesMonth: 10,
    leavesText: 'Sir Matthew Thompson leaves the Midland\'s chair in poor health. He was chairman of the Forth Bridge company as well, and had a baronetcy on the day the bridge was opened.',
    blurb: 'A Bradford brewer, three times its mayor, and chairman of the Midland and of the company that is to bridge the Forth.',
    aims: {
      aggression: 0.4, raiding: 0.45, building: 0.5, pooling: 0.7,
      targets: ['somerset-dorset', 'glasgow-ayr'],
      summary: 'Wants the Scotch traffic by Settle, and a bridge over the Forth to send it on.',
    },
  },
  {
    id: 'paget', name: 'Sir Ernest Paget', born: 1841, heirOf: 'thompson', arrives: 1890, arrivesMonth: 10, color: '#a8324a', cash: 400_000,
    blurb: 'A Nottinghamshire baronet of the Midland board, large, courteous and sure of the Midland\'s place in the world.',
    aims: {
      aggression: 0.35, raiding: 0.5, building: 0.4, pooling: 0.7,
      targets: ['london-tilbury', 'north-staffordshire'],
      summary: 'Keeps the coal moving and the carriages comfortable, and will buy a small railway if it is polite.',
    },
  },
  {
    id: 'huish', name: 'Captain Mark Huish', born: 1808, color: '#1747a6', cash: 380_000, heir: 'moon', leaves: 1858, leavesMonth: 11,
    leavesText: 'Captain Mark Huish resigns as general manager of the North Western. He made it the greatest power on the railways by treaties, threats, and once by locking up another company\'s booking clerk. The board has grown tired of the lawsuits. Richard Moon, who asked most of the questions, is the coming man.',
    blurb: 'General manager of the North Western, late of the Bengal Native Infantry. He has divided the country into friends, enemies and railways that have not been told yet.',
    aims: {
      aggression: 0.85, raiding: 0.5, building: 0.4, pooling: 0.9,
      targets: ['lancaster-carlisle', 'chester-holyhead', 'birkenhead-lancashire', 'shrewsbury-birmingham', 'north-staffordshire'],
      plans: [['london-north-western', 'wolverton', 'oxford'], ['london-north-western', 'crewe', 'shrewsbury']],
      summary: 'Wants every company between London and Aberdeen in an agreement drafted by himself, and the Great Northern starved to death before it opens.',
    },
  },
  {
    id: 'moon', name: 'Sir Richard Moon', born: 1814, heirOf: 'huish', arrives: 1858, arrivesMonth: 11, color: '#1747a6', cash: 500_000, heir: 'stalbridge', leaves: 1891, leavesMonth: 2,
    leavesText: 'Sir Richard Moon retires from the North Western after thirty years in the chair. He warned every new officer never to promise what he could not perform, and to answer letters by return. The dividend was seldom less than six percent, and the trains were seldom more than forty miles an hour.',
    blurb: 'A Liverpool merchant who works for the North Western without pay and expects others to feel the same. Forty miles an hour is fast enough for him.',
    aims: {
      aggression: 0.5, raiding: 0.55, building: 0.45, pooling: 0.8,
      targets: ['lancaster-carlisle', 'chester-holyhead', 'st-helens', 'whitehaven-junction', 'lancashire-yorkshire'],
      plans: [['london-north-western', 'liverpool', 'crewe']],
      summary: 'Wants the North Western to have its share of everything, at the lowest cost that can be got out of it.',
    },
  },
  {
    id: 'stalbridge', name: 'Lord Stalbridge', born: 1837, heirOf: 'moon', arrives: 1891, arrivesMonth: 2, color: '#1747a6', cash: 600_000, heir: 'claughton', leaves: 1911, leavesMonth: 2,
    leavesText: 'Lord Stalbridge leaves the chair of the North Western to Gilbert Claughton. He was a Liberal whip before he was a railwayman, and ran the company as he ran the party, by counting heads beforehand.',
    blurb: 'Richard Grosvenor, brother to the Duke of Westminster, once Mr. Gladstone\'s chief whip.',
    aims: {
      aggression: 0.35, raiding: 0.45, building: 0.35, pooling: 0.85,
      targets: ['lancashire-yorkshire', 'north-staffordshire'],
      summary: 'Would rather come to an arrangement, and generally does.',
    },
  },
  {
    id: 'claughton', name: 'Gilbert Claughton', born: 1856, heirOf: 'stalbridge', arrives: 1911, arrivesMonth: 2, color: '#1747a6', cash: 700_000,
    blurb: 'A bishop\'s son who served his time as an engineer and has run Lord Dudley\'s mines and ironworks.',
    aims: {
      aggression: 0.3, raiding: 0.4, building: 0.3, pooling: 0.9,
      targets: ['lancashire-yorkshire'],
      summary: 'Wants the North Western and the Lancashire and Yorkshire run as one, if Parliament can be brought to look the other way.',
    },
  },
  {
    id: 'russell', name: 'Charles Russell', born: 1786, color: '#21862f', cash: 220_000, heir: 'gooch', leaves: 1855, leavesMonth: 8,
    leavesText: 'Charles Russell resigns the chair of the Great Western after sixteen years. The servants of the company gave him his portrait, which he hung at Paddington, and he is worn out. The broad gauge has lost its best friend. Daniel Gooch, who builds its engines, is thought to be the only man who understands the whole of it.',
    blurb: 'Member for Reading and chairman of the Great Western. He took the broad gauge\'s part before the Gauge Commissioners, and takes it still. He has begun to let the shareholders go without so that the line can go on.',
    aims: {
      aggression: 0.65, raiding: 0.45, building: 0.8, pooling: 0.4,
      targets: ['bristol-exeter', 'south-wales', 'shrewsbury-birmingham', 'shrewsbury-chester', 'birkenhead-lancashire', 'south-devon'],
      plans: [['great-western', 'oxford', 'banbury'], ['great-western', 'banbury', 'birmingham'], ['great-western', 'gloucester', 'hereford']],
      summary: 'Wants the broad gauge at Birmingham and on the Mersey before the money or the Commissioners stop him.',
    },
  },
  {
    id: 'gooch', name: 'Sir Daniel Gooch', born: 1816, heirOf: 'russell', arrives: 1855, arrivesMonth: 8, color: '#21862f', cash: 300_000, heir: 'saunders', leaves: 1889, leavesMonth: 10,
    leavesText: 'Sir Daniel Gooch is dead at Clewer Park. He came to the Great Western at twenty to look after its engines and died its chairman at seventy-three, having laid the Atlantic cable in between. He saved the company in 1866 by spending nothing. He went on spending nothing for some time afterward.',
    blurb: 'The Great Western\'s locomotive superintendent since he was twenty, and its chairman from 1865. He builds the fastest engines in the world and does not trust shareholders, contractors or anything under seven feet wide.',
    aims: {
      aggression: 0.45, raiding: 0.5, building: 0.5, pooling: 0.7,
      targets: ['south-wales', 'oxford-worcester', 'bristol-exeter', 'south-devon', 'cornwall', 'birkenhead-lancashire'],
      plans: [['great-western', 'bristol', 'newport-wales']],
      summary: 'Pays off the debts first, buys up the West second, and gives up the broad gauge only when there is nobody left to argue with.',
    },
  },
  {
    id: 'saunders', name: 'Frederick Saunders', born: 1820, heirOf: 'gooch', arrives: 1889, arrivesMonth: 10, color: '#21862f', cash: 320_000, heir: 'cawdor', leaves: 1895, leavesMonth: 7,
    leavesText: 'Frederick Saunders gives up the Great Western\'s chair. He came to the company\'s office as a young man, and saw the last broad gauge train away from Paddington in May 1892.',
    blurb: 'Secretary of the Great Western for twenty-three years, as his uncle was before him, and now its chairman. He has known the company since it was all broad.',
    aims: {
      aggression: 0.3, raiding: 0.35, building: 0.45, pooling: 0.75,
      targets: ['cornwall'],
      plans: [['great-western', 'swindon', 'bristol']],
      summary: 'Means to lay the last of the narrow rails and leave the rest to younger men.',
    },
  },
  {
    id: 'cawdor', name: 'Viscount Emlyn', born: 1847, heirOf: 'saunders', arrives: 1895, arrivesMonth: 7, color: '#21862f', cash: 450_000, heir: 'baldwin', leaves: 1905, leavesMonth: 3,
    leavesText: 'Earl Cawdor, who was Lord Emlyn when he came to the Great Western, leaves its chair to be First Lord of the Admiralty. He found a railway that was a joke about sleeping passengers and leaves the fastest trains in the country.',
    blurb: 'Heir to an earldom and half of Pembrokeshire. He thinks the Great Western has been asleep, and has said so to its officers.',
    aims: {
      aggression: 0.5, raiding: 0.4, building: 0.85, pooling: 0.5,
      targets: ['cornwall', 'cambrian', 'taff-vale'],
      plans: [['great-western', 'frome', 'taunton'], ['great-western', 'carmarthen', 'fishguard']],
      summary: 'Means to take the bends out of the Great Way Round, one cutoff at a time.',
    },
  },
  {
    id: 'baldwin', name: 'Alfred Baldwin', born: 1841, heirOf: 'cawdor', arrives: 1905, arrivesMonth: 3, color: '#21862f', cash: 500_000, heir: 'churchill', leaves: 1908, leavesMonth: 2,
    leavesText: 'Alfred Baldwin sat through a meeting of the Great Western\'s board this morning and died in the afternoon. His son Stanley takes his seat in the House, where nobody expects very much of him.',
    blurb: 'A Worcestershire ironmaster and Member for Bewdley, quiet, devout and exact.',
    aims: {
      aggression: 0.3, raiding: 0.35, building: 0.6, pooling: 0.75,
      targets: ['cambrian'],
      plans: [['great-western', 'frome', 'taunton'], ['great-western', 'carmarthen', 'fishguard']],
      summary: 'Pays for Lord Cawdor\'s cutoffs, and checks the bill.',
    },
  },
  {
    id: 'churchill', name: 'Viscount Churchill', born: 1864, heirOf: 'baldwin', arrives: 1908, arrivesMonth: 2, color: '#21862f', cash: 500_000,
    blurb: 'A courtier who carries the Sword of State on great days and the Great Western\'s dividend on the others. He is six feet four, and shareholders do not interrupt him.',
    aims: {
      aggression: 0.35, raiding: 0.4, building: 0.6, pooling: 0.7,
      targets: ['cambrian', 'taff-vale', 'barry'],
      plans: [['great-western', 'london', 'banbury']],
      summary: 'Finishes what Lord Cawdor began, and looks at the Welsh coal lines as other men look at pheasants.',
    },
  },
  {
    id: 'denison', name: 'Edmund Denison', born: 1787, color: '#1f7a55', cash: 300_000, heir: 'packe', leaves: 1864, leavesMonth: 12,
    leavesText: 'Edmund Denison resigns the chair of the Great Northern, at seventy-seven. He leaves a straight line from London to Doncaster that three richer companies swore should never be built.',
    blurb: 'Member for the West Riding, six feet tall, with a voice that has emptied committee rooms. He beat Hudson\'s hired counsel through two sessions to get the Great Northern\'s Act, and now has to find five millions to build it.',
    aims: {
      aggression: 0.8, raiding: 0.2, building: 1, pooling: 0.25,
      targets: ['east-anglian', 'south-yorkshire'],
      plans: [['great-northern', 'peterborough', 'boston-lincs'], ['great-northern', 'london', 'hitchin'], ['great-northern', 'hitchin', 'peterborough'], ['great-northern', 'peterborough', 'grantham'], ['great-northern', 'grantham', 'newark-notts'], ['great-northern', 'newark-notts', 'doncaster']],
      summary: 'Wants a straight line from London to York, and will take no man\'s guarantee, no man\'s terms and no man\'s advice.',
    },
  },
  {
    id: 'packe', name: 'Colonel George Hussey Packe', born: 1796, heirOf: 'denison', arrives: 1864, arrivesMonth: 12, color: '#1f7a55', cash: 280_000, heir: 'colville', leaves: 1874, leavesMonth: 7,
    leavesText: 'Colonel Packe of the Great Northern is dead. He was wounded at Waterloo with the Thirteenth Light Dragoons, and got the Great Northern to Leeds, which took longer.',
    blurb: 'A Lincolnshire squire who fought at Waterloo and gave Mr. Denison his vote through every meeting since the first.',
    aims: {
      aggression: 0.5, raiding: 0.3, building: 0.6, pooling: 0.5,
      targets: ['cheshire-lines'],
      plans: [['great-northern', 'grantham', 'lincoln'], ['great-northern', 'boston-lincs', 'skegness']],
      summary: 'Holds the line Mr. Denison built, and carries it into the West Riding.',
    },
  },
  {
    id: 'colville', name: 'Lord Colville of Culross', born: 1818, heirOf: 'packe', arrives: 1874, arrivesMonth: 7, color: '#1f7a55', cash: 320_000, heir: 'allerton', leaves: 1895, leavesMonth: 5,
    leavesText: 'Lord Colville gives up the chair of the Great Northern. Its trains are the fastest to the North, and its dividends have not kept up with them.',
    blurb: 'A Scottish peer and a courtier, Master of the Buckhounds and afterward Chamberlain to the Princess of Wales. He likes the Great Northern\'s expresses to be first, and they usually are.',
    aims: {
      aggression: 0.6, raiding: 0.3, building: 0.6, pooling: 0.5,
      targets: ['eastern-midlands', 'cheshire-lines'],
      plans: [['great-northern', 'nottingham', 'derby'], ['great-northern', 'boston-lincs', 'skegness']],
      summary: 'Holds the East Coast against all comers, and pushes branches into the Midland\'s coal.',
    },
  },
  {
    id: 'allerton', name: 'William Jackson, Lord Allerton', born: 1840, heirOf: 'colville', arrives: 1895, arrivesMonth: 5, color: '#1f7a55', cash: 400_000, leaves: 1908, leavesMonth: 3,
    leavesText: 'Lord Allerton leaves the Great Northern\'s chair to the board. He had hoped to leave it joined to the Great Central, and the Railway Commissioners would not have it.',
    blurb: 'A Leeds tanner who rebuilt his father\'s bankrupt business and became Chief Secretary for Ireland. The railway is a rest.',
    aims: {
      aggression: 0.3, raiding: 0.4, building: 0.4, pooling: 0.85,
      targets: ['hull-barnsley'],
      summary: 'Thinks there are too many railways competing for too little, and wants working agreements with all of them.',
    },
  },
  {
    id: 'chaplin', name: 'William Chaplin', born: 1787, color: '#d08a00', cash: 330_000, heir: 'mangles', leaves: 1858, leavesMonth: 7,
    leavesText: 'William Chaplin gives up the South Western\'s chair for the last time. He owned two thousand coach horses once, sold them all in a season and put the money in the railway that ruined the rest of his trade.',
    blurb: 'Once the greatest coach proprietor in England, with sixty coaches out of the Swan with Two Necks. He sold them in time and bought into the South Western, which he chairs.',
    aims: {
      aggression: 0.45, raiding: 0.3, building: 0.6, pooling: 0.6,
      targets: ['north-devon'],
      plans: [['south-western', 'winchester', 'portsmouth'], ['south-western', 'basingstoke', 'salisbury']],
      summary: 'Keeps the broad gauge out of the South, and will go to Exeter when somebody else will pay for it.',
    },
  },
  {
    id: 'mangles', name: 'Charles Mangles', born: 1798, heirOf: 'chaplin', arrives: 1858, arrivesMonth: 7, color: '#d08a00', cash: 350_000, heir: 'dutton', leaves: 1872, leavesMonth: 9,
    leavesText: 'Captain Mangles retires from the South Western, having taken it to Exeter, Portsmouth and the edge of Cornwall against the wishes of three other railways.',
    blurb: 'A shipowner and East India captain, one of the family that sent the first settlers to Western Australia. He steers the South Western west.',
    aims: {
      aggression: 0.55, raiding: 0.35, building: 0.75, pooling: 0.5,
      targets: ['north-devon', 'somerset-dorset'],
      plans: [['south-western', 'salisbury', 'yeovil'], ['south-western', 'yeovil', 'exeter'], ['south-western', 'guildford', 'portsmouth'], ['south-western', 'exeter', 'plymouth']],
      summary: 'Wants a line of his own to Exeter and Plymouth, on the right gauge, and by the front door.',
    },
  },
  {
    id: 'dutton', name: 'Ralph Dutton', born: 1821, heirOf: 'mangles', arrives: 1872, arrivesMonth: 9, color: '#d08a00', cash: 380_000, heir: 'scotter', leaves: 1892, leavesMonth: 10,
    leavesText: 'Ralph Dutton of the South Western is dead. He had been buying Southampton docks for the company, and lived to see the bill pass. Charles Scotter, the manager who talked him into it, has the running of the line.',
    blurb: 'A Hampshire squire and sportsman who knows most of the South Western\'s stationmasters by name.',
    aims: {
      aggression: 0.35, raiding: 0.35, building: 0.5, pooling: 0.75,
      targets: ['somerset-dorset'],
      plans: [['south-western', 'southampton', 'bournemouth']],
      summary: 'Wants the seaside, the Army and the Channel boats, and no quarrels.',
    },
  },
  {
    id: 'scotter', name: 'Sir Charles Scotter', born: 1835, heirOf: 'dutton', arrives: 1892, arrivesMonth: 10, color: '#d08a00', cash: 400_000, leaves: 1910, leavesMonth: 12,
    leavesText: 'Sir Charles Scotter is dead. He began as a booking clerk at Hull and made Southampton the greatest passenger port in the country.',
    blurb: 'A clerk from Hull who rose to run the South Western. He made it buy Southampton docks, and the Atlantic liners are following.',
    aims: {
      aggression: 0.4, raiding: 0.35, building: 0.55, pooling: 0.75,
      summary: 'Builds docks, and lets the docks build the traffic.',
    },
  },
  {
    id: 'pease', name: 'Joseph Pease', born: 1799, color: '#0b8f8a', cash: 330_000, leaves: 1872, leavesMonth: 2,
    leavesText: 'Joseph Pease is dead at Darlington. He was the first Quaker in the House of Commons and the maker of Middlesbrough, which was one farmhouse when he bought it. It has forty thousand people now.',
    blurb: 'The Quaker son of Edward Pease, who built the Stockton and Darlington. He founded Middlesbrough, owns ten thousand acres of coal and never raises his voice.',
    aims: {
      aggression: 0.2, raiding: 0.2, building: 0.5, pooling: 0.9,
      targets: ['stockton-hartlepool'],
      plans: [['stockton-darlington', 'darlington', 'kendal']],
      summary: 'Keeps the coal moving to the Tees on fair terms, and will join a larger company when the terms are fair too.',
    },
  },
  {
    id: 'leeman', name: 'George Leeman', born: 1809, arrives: 1849, arrivesMonth: 5, color: '#5c3d8a', cash: 160_000, heir: 'dale', leaves: 1880, leavesMonth: 5,
    arrivesText: 'George Leeman, a York solicitor, has spent the winter going through Mr. Hudson\'s accounts, and has been thanked for it by nearly everyone.',
    leavesText: 'George Leeman gives up the North Eastern\'s chair. He made one honest company out of the pieces of Hudson\'s kingdom, and the statue York meant to put up to Hudson is now going to be of him.',
    takesOver: [
      { railroad: 'york-newcastle-berwick', from: 'board', year: 1849, month: 5, text: 'The York, Newcastle and Berwick puts itself in the hands of the men who found Mr. Hudson out. George Leeman is the ablest of them.' },
      { railroad: 'york-north-midland', from: 'board', year: 1849, month: 5, text: 'The York and North Midland does the same. Mr. Leeman says the two companies ought to be one, and that Leeds ought to come in with them.' },
    ],
    blurb: 'A York solicitor and a Radical, for years the only man in the city who would say in public what he thought of George Hudson.',
    aims: {
      aggression: 0.4, raiding: 0.55, building: 0.5, pooling: 0.7,
      targets: ['leeds-thirsk', 'stockton-darlington', 'newcastle-carlisle', 'stockton-hartlepool'],
      plans: [['york-north-midland', 'york', 'doncaster']],
      summary: 'Wants every railway between the Humber and the Tweed in one company, with its accounts open.',
    },
  },
  {
    id: 'dale', name: 'Sir David Dale', born: 1829, heirOf: 'leeman', arrives: 1880, arrivesMonth: 5, color: '#5c3d8a', cash: 350_000, leaves: 1906, leavesMonth: 4,
    leavesText: 'Sir David Dale is dead at York. Employers and ironworkers in the North East had settled their quarrels before his table for forty years, and the North Eastern was the first railway to talk to a union.',
    blurb: 'An ironmaster of Darlington, on the North Eastern\'s board, and the best arbitrator in the North. He thinks a strike is a kind of accident, and may be prevented.',
    aims: {
      aggression: 0.25, raiding: 0.4, building: 0.45, pooling: 0.85,
      targets: ['hull-barnsley'],
      summary: 'Wants the North East to itself, and to deserve it.',
    },
  },
  {
    id: 'peto', name: 'Samuel Morton Peto', born: 1809, color: '#7a3db0', cash: 420_000, leaves: 1866, leavesMonth: 5,
    broke: {
      house: 'overend',
      spared: 'Peto and Betts are still paying. Half the contractors in England have gone under with the finance companies, and it was said that the partners would be next. Sir Morton Peto is in his place in the House on Monday, and speaks on the drains.',
      dies: 1889, month: 11, text: 'Sir Samuel Morton Peto is dead at Tunbridge Wells at eighty. He built railways from Norfolk to Canada, the one at Balaclava at cost, and Nelson\'s Column. His shares go to be sold for a large family.',
    },
    leavesText: 'Peto and Betts have stopped payment. Overend, Gurney and Company failed on Thursday, and the contractors\' paper went with it. Sir Morton Peto had built the Chatham line for its own shares and then borrowed on them. His debts are four millions. He tells the House he will resign his seat, and Mr. Gladstone and Mr. Disraeli both say they are sorry to see him go.',
    blurb: 'A Baptist building contractor, Member for Norwich, who put up Nelson\'s Column and employs more men than the Army has in Ireland. He pays them in money and not in beer. He is paid in shares.',
    aims: {
      aggression: 0.3, raiding: 0.45, building: 1, pooling: 0.6,
      targets: ['eastern-union', 'london-tilbury', 'oxford-worcester', 'london-chatham'],
      plans: [['norfolk', 'ipswich', 'lowestoft'], ['norfolk', 'norwich', 'cromer']],
      summary: 'Will build any railway for anyone, and take the railway as his fee.',
    },
  },
  {
    id: 'brassey', name: 'Thomas Brassey', born: 1805, color: '#6b4a2b', cash: 520_000, leaves: 1870, leavesMonth: 12,
    leavesText: 'Thomas Brassey is dead at St. Leonards. He had built one mile in every three of the railways of Britain and three quarters of those in France, and lines in Canada, India, Australia and the Argentine. He left more than three millions and, as far as anybody can discover, no enemies.',
    blurb: 'The greatest contractor in the world, a Cheshire farmer\'s son with an army of seventy-five thousand navvies. When the Barentin viaduct fell down he put it up again at his own expense, without being asked.',
    aims: {
      aggression: 0.1, raiding: 0.35, building: 0.9, pooling: 0.8,
      targets: ['shrewsbury-hereford', 'north-devon', 'birkenhead-lancashire'],
      plans: [['shrewsbury-hereford', 'shrewsbury', 'hereford']],
      summary: 'Finds a railway that cannot be finished, finishes it, and runs it himself until somebody wants to buy it.',
    },
  },
  {
    id: 'laing', name: 'Samuel Laing', born: 1812, arrives: 1848, arrivesMonth: 7, color: '#c76a1a', cash: 200_000, leaves: 1896, leavesMonth: 6,
    arrivesText: 'Samuel Laing leaves the Railway Department of the Board of Trade, where he drafted the penny a mile, to be chairman of the Brighton.',
    leavesText: 'Samuel Laing leaves the Brighton\'s chair at eighty-four. He has been Finance Minister of India, a best-selling author on the origin of man, and chairman twice. He was sent for the second time because the company was bankrupt, and he left it rich.',
    takesOver: { railroad: 'london-brighton', from: 'board', year: 1848, month: 7, text: 'The Brighton\'s shareholders put their own board out and Mr. Laing in. He has promised to spend nothing, and to run more trains.' },
    blurb: 'Second Wrangler, civil servant and now railway chairman. He wrote the clause that gives every village a train at a penny a mile, and will have to run them.',
    aims: {
      aggression: 0.35, raiding: 0.35, building: 0.45, pooling: 0.75,
      targets: ['south-eastern'],
      plans: [['london-brighton', 'lewes', 'eastbourne'], ['london-brighton', 'lewes', 'tunbridge-wells']],
      summary: 'Wants the triangle between London, Hastings and Portsmouth, and nobody else in it.',
    },
  },
  {
    id: 'watkin', name: 'Sir Edward Watkin', born: 1819, arrives: 1854, arrivesMonth: 1, color: '#3d3d3d', cash: 260_000, heir: 'henderson', leaves: 1894, leavesMonth: 5,
    arrivesText: 'Edward Watkin, who learned his trade under Captain Huish, has gone to manage the Sheffield company. He is thirty-four and has been ill from overwork twice.',
    leavesText: 'Sir Edward Watkin has had a stroke and gives up his chairs, the Sheffield, the South Eastern and the Metropolitan all together. The London extension has its Act. The Channel Tunnel is a mile and a quarter long and stops under the sea. The tower at Wembley, which was to be taller than Mr. Eiffel\'s, has reached the first stage.',
    takesOver: [
      { railroad: 'manchester-sheffield', from: 'board', year: 1854, month: 1, text: 'The Sheffield company gives Mr. Watkin the general manager\'s room and a free hand. He has begun by falling out with the Great Northern.' },
      { railroad: 'south-eastern', from: 'board', year: 1866, month: 3, text: 'Edward Watkin is chairman of the South Eastern as well as the Sheffield. He has been seen looking at a map of France.' },
      { railroad: 'metropolitan', from: 'board', year: 1872, month: 8, text: 'The Metropolitan\'s shareholders have thrown out their board and sent for Sir Edward Watkin. He is asked to go down the tunnel and does not care for it. He would like to take it to Harrow.' },
    ],
    blurb: 'A Manchester cotton merchant\'s son who cannot see two railways without wanting to join them, or two companies without setting them at odds. He means to run a train from Manchester to Paris.',
    aims: {
      aggression: 0.95, raiding: 0.75, building: 0.8, pooling: 0.2,
      targets: ['south-yorkshire', 'cheshire-lines', 'london-chatham', 'hull-barnsley', 'east-lancashire'],
      plans: [['manchester-sheffield', 'manchester', 'warrington'], ['manchester-sheffield', 'warrington', 'liverpool'], ['south-eastern', 'london', 'tonbridge'], ['manchester-sheffield', 'sheffield', 'chesterfield'], ['manchester-sheffield', 'chesterfield', 'nottingham'], ['manchester-sheffield', 'nottingham', 'leicester']],
      summary: 'Wants one railway from Manchester to Paris under his own hand, and will fight the whole of the rest of the interest to get it.',
    },
  },
  {
    id: 'henderson', name: 'Sir Alexander Henderson', born: 1850, heirOf: 'watkin', arrives: 1894, arrivesMonth: 5, color: '#3d3d3d', cash: 900_000,
    blurb: 'A stockbroker who has financed railways from the Argentine to the Severn, and collects Spanish pictures. He finds the money for the Great Central that it does not earn.',
    aims: {
      aggression: 0.55, raiding: 0.6, building: 0.75, pooling: 0.5,
      targets: ['south-yorkshire', 'cheshire-lines', 'hull-barnsley'],
      plans: [['manchester-sheffield', 'leicester', 'rugby'], ['manchester-sheffield', 'rugby', 'london']],
      summary: 'Finishes the last main line to London, and builds the port of Immingham to feed it.',
    },
  },
  {
    id: 'forbes', name: 'James Staats Forbes', born: 1823, arrives: 1861, arrivesMonth: 4, color: '#b03a6e', cash: 180_000, leaves: 1898, leavesMonth: 12,
    arrivesText: 'James Staats Forbes, who has been managing the Dutch Rhenish Railway, has been sent for to manage the Chatham. The company has not paid its butcher.',
    leavesText: 'James Staats Forbes gives up the Chatham. He kept it alive for thirty-seven years on nothing but charm, and fought Sir Edward Watkin for every passenger in Kent. It is to be worked with the South Eastern after New Year. His collection of Corots is worth more than its ordinary stock.',
    takesOver: [
      { railroad: 'london-chatham', from: 'board', year: 1861, month: 4, text: 'The Chatham gives itself into the hands of Mr. Forbes, who can persuade a creditor of nearly anything.' },
      { railroad: 'district', from: 'board', year: 1872, month: 10, text: 'The District has made Mr. Forbes its chairman. Sir Edward Watkin has the Metropolitan, at the other end of the same tunnel, and the two companies have stopped speaking.' },
    ],
    blurb: 'An Aberdeen man trained in Brunel\'s drawing office. He has perfect manners, a fine eye for a picture and a railway with no money at all.',
    aims: {
      aggression: 0.8, raiding: 0.4, building: 0.7, pooling: 0.3,
      targets: ['london-tilbury', 'south-eastern'],
      plans: [['london-chatham', 'rochester-kent', 'margate'], ['london-chatham', 'london', 'maidstone']],
      summary: 'Goes everywhere in Kent that the South Eastern goes, because it is there already.',
    },
  },
  {
    id: 'yerkes', name: 'Charles Tyson Yerkes', born: 1837, arrives: 1900, arrivesMonth: 9, color: '#b83280', cash: 900_000, heir: 'speyer', leaves: 1905, leavesMonth: 12,
    arrivesText: 'Charles Tyson Yerkes has taken rooms at the Hotel Cecil. He had the streetcars of Chicago for fifteen years, and sold them when a crowd came to the City Hall with ropes. He has given a hundred thousand pounds for an Act of Parliament to dig a tube to Hampstead, and says that in twenty years people will live out there.',
    leavesText: 'Charles Tyson Yerkes is dead at the Waldorf-Astoria in New York, with three tubes dug under London and not one of them open. He left a gallery of Old Masters, two houses on Fifth Avenue, a widow who was not speaking to him, and debts that were larger than any of it. Sir Edgar Speyer, whose bank sold the shares, has had to take the chair himself.',
    takesOver: { railroad: 'district', from: 'board', year: 1901, month: 3, text: 'Mr. Yerkes of Chicago has bought up the District, which had not had an offer in thirty years. He means to take the steam engines out of it and put electricity in.' },
    blurb: 'Seven months in a Philadelphia prison did his credit no harm in Chicago, where he bought the streetcars and the aldermen with them. It is the straphangers who pay the dividends, he says, and London has more of them than anywhere.',
    aims: {
      aggression: 0.75, raiding: 0.7, building: 0.8, pooling: 0.5,
      targets: ['metropolitan', 'central-london', 'city-south-london'],
      summary: 'Wants every railway under London lit from one power station, and somebody else\'s money to do it with.',
    },
  },
  {
    id: 'speyer', name: 'Sir Edgar Speyer', born: 1862, heirOf: 'yerkes', arrives: 1905, arrivesMonth: 12, color: '#b83280', cash: 1_600_000,
    blurb: 'A banker of Frankfurt, New York and Lothbury who pays for the Promenade Concerts and for Captain Scott. He sold Mr. Yerkes\'s notes to his own customers, and does not mean to let them down.',
    aims: {
      aggression: 0.45, raiding: 0.6, building: 0.5, pooling: 0.75,
      targets: ['central-london', 'city-south-london', 'metropolitan'],
      summary: 'Holds the Underground up until young Mr. Stanley can make it pay, and buys the other tubes to help.',
    },
  },
  {
    id: 'hodgson', name: 'Richard Hodgson', born: 1812, arrives: 1855, arrivesMonth: 9, color: '#8a6d1f', cash: 150_000, heir: 'stirling', leaves: 1866, leavesMonth: 11,
    arrivesText: 'Richard Hodgson of Carham Hall, late Member for Berwick, takes the chair of the North British.',
    leavesText: 'The North British\'s accounts have been cooked, on the chairman\'s written orders. The new secretary refused to sign them. Richard Hodgson doubled the size of the company and paid for it with money that was not there. He leaves by the back stairs, and John Stirling of Kippendavie is put in to count what is left.',
    takesOver: { railroad: 'north-british', from: 'board', year: 1855, month: 9, text: 'The North British has a new chairman in Richard Hodgson of Carham, who says that what is wrong with it is that it is too small.' },
    blurb: 'A Border landowner with a genius for amalgamation and a loose way with a balance sheet.',
    aims: {
      aggression: 0.8, raiding: 0.8, building: 0.85, pooling: 0.2,
      targets: ['edinburgh-northern', 'edinburgh-glasgow', 'dundee-perth', 'scottish-central'],
      plans: [['north-british', 'hawick', 'carlisle']],
      summary: 'Wants the North British to be as large as the Caledonian, and will see about the money afterward.',
    },
  },
  {
    id: 'stirling', name: 'John Stirling of Kippendavie', born: 1811, heirOf: 'hodgson', arrives: 1866, arrivesMonth: 11, color: '#8a6d1f', cash: 220_000, heir: 'tweeddale', leaves: 1882, leavesMonth: 7,
    leavesText: 'John Stirling of Kippendavie is dead. He brought the North British back from ruin, took it over the Tay, and saw the bridge go down with a train on it. The new one is begun.',
    blurb: 'A Stirlingshire laird who sorted out the Scottish North Eastern and has now been asked to sort out the North British.',
    aims: {
      aggression: 0.4, raiding: 0.4, building: 0.6, pooling: 0.7,
      targets: ['dundee-perth'],
      plans: [['north-british', 'arbroath', 'montrose']],
      summary: 'Pays what is owed, and then means to put bridges where the ferries are.',
    },
  },
  {
    id: 'tweeddale', name: 'The Marquess of Tweeddale', born: 1826, heirOf: 'stirling', arrives: 1882, arrivesMonth: 7, color: '#8a6d1f', cash: 420_000, leaves: 1899, leavesMonth: 6,
    leavesText: 'The Marquess of Tweeddale resigns from the North British after a quarrel about the general manager. He had the Forth Bridge opened by the Prince of Wales in a gale, and raced the Caledonian to Aberdeen.',
    blurb: 'Late of the Bengal Civil Service, and a director of half the telegraph companies in the world. He likes a large scheme and a fast train.',
    aims: {
      aggression: 0.65, raiding: 0.5, building: 0.75, pooling: 0.4,
      targets: ['west-highland', 'glasgow-ayr'],
      plans: [['north-british', 'edinburgh', 'dunfermline']],
      summary: 'Wants the Forth bridged, Aberdeen reached first, and the West Highlands opened before the Caledonian thinks of it.',
    },
  },
  {
    id: 'sutherland', name: 'The Duke of Sutherland', born: 1828, arrives: 1865, arrivesMonth: 7, color: '#47703a', cash: 600_000, leaves: 1892, leavesMonth: 9,
    arrivesText: 'The Duke of Sutherland is putting money into railways in the far North. He owns a million and a quarter acres of it, and likes to drive the engine himself.',
    leavesText: 'The third Duke of Sutherland is dead at Dunrobin. He spent a quarter of a million on railways to Wick and Thurso that will never pay him a farthing, kept his own engine and coach, and was a tolerable driver.',
    takesOver: { railroad: 'highland', from: 'board', year: 1865, month: 7, text: 'The Inverness lines join to make the Highland Railway, with the Duke of Sutherland as its largest shareholder and its keenest fireman.' },
    blurb: 'The largest landowner in Britain. He serves on fire engines for amusement, brought Garibaldi to London and is building a railway through his own deer.',
    aims: {
      aggression: 0.2, raiding: 0.15, building: 0.9, pooling: 0.7,
      targets: ['great-north-scotland'],
      plans: [['highland', 'dingwall', 'wick'], ['highland', 'wick', 'thurso']],
      summary: 'Wants a railway to the top of Scotland, and will pay for it himself if nobody else can see the point.',
    },
  },
  {
    id: 'davies', name: 'David Davies of Llandinam', born: 1818, arrives: 1884, arrivesMonth: 8, color: '#7d2f2f', cash: 500_000, leaves: 1890, leavesMonth: 7,
    arrivesText: 'David Davies, who began in a sawpit and now owns the Ocean collieries, is tired of waiting for a berth at Cardiff. He has got an Act for a dock of his own at Barry, and a railway to it.',
    leavesText: 'David Davies is dead at Llandinam, a year after the Barry dock opened. He sawed planks as a boy, built half the railways of mid Wales, and sank the deepest pits in the Rhondda with his last pound. The first million tons of coal has gone out from Barry.',
    takesOver: { railroad: 'barry', from: 'board', year: 1884, month: 8, text: 'The Barry company is Mr. Davies\'s. The Marquess of Bute\'s lawyers fought it through two sessions, and cost him as much as a mile of dock wall.' },
    blurb: 'Top Sawyer Davies, a Calvinistic Methodist who will not travel on a Sunday or be told anything on the other days.',
    aims: {
      aggression: 0.7, raiding: 0.2, building: 1, pooling: 0.1,
      targets: ['taff-vale'],
      plans: [['barry', 'barry', 'cardiff'], ['barry', 'barry', 'pontypridd']],
      summary: 'Wants the Rhondda\'s coal at Barry, and the Marquess of Bute can do as he pleases with Cardiff.',
    },
  },
];

const ID = 'railway-interest-1848';
const cities: City[] = britishTowns(1848);

export const railwayInterest1848: RailScenario = {
  id: ID,
  minFlow: 0.55,
  name: 'The Railway Interest',
  region: 'Great Britain',
  startYear: 1848,
  endYear: 1914,
  endMonth: 8,
  startingCash: 250_000,
  currency: '£',
  opening: 'The Mania is over and the bill has come in. Four thousand miles are building, every company is calling for money, and the shareholders have none.',
  cities: [...cities, ...edgeTownsOf(ID), ...londonCities()],
  edgeLines: edgeLinesOf(ID),
  railroads,
  barons,
  bounds: { west: -6.75, east: 2.05, south: 49.95, north: 58.8 },
  census: 1848,
  sourceNote: 'Routes, mileages and opening dates follow the lines as they were built. Capital, in pounds, is approximate, chosen to show each company\'s size against the others. Populations are rounded from the censuses of 1841 and 1851, with neighboring towns counted together where the map has one dot for them.',
};
