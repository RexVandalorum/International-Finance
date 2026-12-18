import type { Biography } from './biographies';
import type { Figure, RailHistory } from './history';

// The History pages for the Railway Mania: the British barons in the game,
// the engineers and contractors of the age, and three of the great companies.
// Dates are as the standard histories give them and are set down from
// memory: check them against a reference before leaning on any one.

const MANIA = 'railway-mania-1844';

export const BRITISH_BIOGRAPHIES: Biography[] = [
  {
    id: 'hudson',
    born: '10 March 1800, Howsham, Yorkshire',
    died: '14 December 1871, London',
    roads: ['York and North Midland', 'Midland', 'Newcastle and Darlington Junction', 'York, Newcastle and Berwick', 'Eastern Counties', 'Sunderland Dock'],
    paragraphs: [
      'George Hudson was a draper\'s apprentice in York who married his master\'s daughter, became a partner and in 1827 inherited thirty thousand pounds from a great-uncle. He put it into the Tory party of York, a joint-stock bank and a railway, the York and North Midland, which opened in 1839 to join York to the line for London.',
      'In 1844 he made the Midland Railway out of three companies that had spent years undercutting each other, and in the next three years he took the lines north to Newcastle and Berwick, leased the Eastern Counties and bought the Hull and Selby. At the height of the mania he controlled more than a thousand miles of railway, sat in Parliament for Sunderland, and entertained the peerage at Albert Gate. Sydney Smith called him the Railway King and the name stuck.',
      'In 1849 shareholders\' committees found that he had paid dividends out of capital, sold his own iron and land to his companies at his own prices and kept money that was theirs. He resigned every chair within a few months, repaid what he could, and spent much of the rest of his life abroad to escape his creditors.',
    ],
    accomplishments: ['Formed the Midland Railway in 1844, the first great railway amalgamation', 'Brought the East Coast route through to Newcastle and Berwick by 1847', 'Built the Sunderland docks and drew the railways to York'],
    scandals: ['Paid dividends out of capital on the Eastern Counties and the York, Newcastle and Berwick', 'Sold shares and rails to his own companies at a profit to himself', 'Was found to owe his companies some six hundred thousand pounds in 1849'],
  },
  {
    id: 'glyn',
    born: '27 March 1797, London',
    died: '24 July 1873, London',
    roads: ['London and Birmingham', 'London and North Western'],
    paragraphs: [
      'George Carr Glyn was the son of a Lord Mayor of London and a partner in the family bank in Lombard Street, Glyn, Halifax, Mills and Company, which became the bankers to most of the new railway companies. He was chairman of the London and Birmingham from its opening in 1838.',
      'He believed the companies should settle their quarrels by agreement, and he did more than any man to set up the Railway Clearing House in 1842, through which the companies settled each other\'s through traffic. In 1846 he joined the London and Birmingham, the Grand Junction and the Manchester and Birmingham as the London and North Western, the largest company in the world, and was its first chairman.',
    ],
    accomplishments: ['Founded the Railway Clearing House in 1842', 'Made the London and North Western in 1846 and chaired it until 1852', 'Raised to the peerage as Lord Wolverton in 1869'],
    scandals: ['Let Captain Huish make the "Euston Square Confederacy" of the 1850s, a ring to keep rival lines out of the North'],
  },
  {
    id: 'moss',
    born: '1782, Liverpool',
    died: '1858, Otterspool, near Liverpool',
    roads: ['Liverpool and Manchester', 'Grand Junction'],
    paragraphs: [
      'John Moss was a Liverpool banker and merchant, a slave owner in British Guiana until emancipation, and one of the leaders of the Liverpool men who paid for the Liverpool and Manchester. He was chairman of the Grand Junction from its incorporation in 1833.',
      'The Liverpool party held the Grand Junction against the London and Birmingham for a decade, threatening to build or back rival lines to London whenever Euston Square pressed it too hard, until the two were joined in 1846.',
    ],
    accomplishments: ['Chaired the Grand Junction, the first trunk railway, through its building and its best years', 'Drove the Grand Junction\'s amalgamation with the Liverpool and Manchester in 1845'],
    scandals: ['Received compensation for the slaves on his plantation when slavery was abolished in 1834'],
  },
  {
    id: 'russell',
    born: '1786',
    died: '15 May 1856, Swallowfield Park, Berkshire',
    roads: ['Great Western'],
    paragraphs: [
      'Charles Russell was a soldier\'s son and the member for Reading, who took the chair of the Great Western in 1839 when its shareholders were close to throwing Brunel and his broad gauge out. He kept them both.',
      'Under him the Great Western fought the gauge war, before the Gauge Commission in 1845, in the committee rooms of every session, and on the ground in the Midlands and South Wales, where it backed broad-gauge lines into country the narrow gauge claimed. He was chairman for seventeen years.',
    ],
    accomplishments: ['Held the Great Western together through the shareholders\' revolt of 1838 and 1839', 'Carried the broad gauge to Birmingham, Wolverhampton and South Wales'],
    scandals: ['Lost the gauge war in Parliament with the Gauge Act of 1846'],
  },
  {
    id: 'chaplin',
    born: '1787',
    died: '24 April 1859, London',
    roads: ['London and South Western'],
    paragraphs: [
      'William Chaplin inherited a small coaching business and made it the greatest in England. By the 1830s he owned sixty-four coaches and some two thousand horses, and ran them out of the Swan with Two Necks in Lad Lane and four other London inns.',
      'He saw what the railways would do to the coaches and sold out before they did it, putting his money into the London and Southampton, which became the London and South Western. He was its chairman through the mania and the fight to keep the broad gauge out of Hampshire and Dorset, and he sat in Parliament for Salisbury.',
    ],
    accomplishments: ['Took the South Western to Salisbury, Portsmouth and Dorchester', 'Founded the carriers Chaplin and Horne, the railways\' agents for parcels'],
    scandals: [],
  },
  {
    id: 'pease',
    born: '22 June 1799, Darlington',
    died: '8 February 1872, Darlington',
    roads: ['Stockton and Darlington', 'Middlesbrough and Redcar'],
    paragraphs: [
      'Joseph Pease was the son of Edward Pease, the Quaker wool merchant who backed George Stephenson and the Stockton and Darlington. He wrote the line\'s first prospectus and ran it for forty years.',
      'In 1829 he and five other Friends bought a farm at the mouth of the Tees and laid out a coal port on it, which became Middlesbrough. In 1832 he was elected for South Durham, the first Quaker to sit in the House of Commons. His family\'s collieries, ironworks and lines made them the richest family in the North East.',
    ],
    accomplishments: ['Founded Middlesbrough in 1830', 'Kept the Stockton and Darlington independent and paying until it joined the North Eastern in 1863'],
    scandals: [],
  },
  {
    id: 'peto',
    born: '4 August 1809, Woking, Surrey',
    died: '13 November 1889, Blackheath, Kent',
    roads: ['Norfolk', 'Eastern Counties', 'Chester and Holyhead', 'Great Northern'],
    paragraphs: [
      'Samuel Morton Peto was apprenticed to his uncle, a builder, and with his cousin Thomas Grissell built the Reform Club, Nelson\'s Column and the new Houses of Parliament. From the 1840s he built railways, first in East Anglia and then everywhere, with Edward Betts and Thomas Brassey, often taking his pay in the shares of the company he was building for.',
      'He was a Baptist and a Liberal member of Parliament, a good employer by the lights of the day, and a great host at Somerleyton. His firm failed in 1866 with the bank of Overend, Gurney, and he was ruined.',
    ],
    accomplishments: ['Built the Great Northern\'s line from London to Peterborough', 'Built the Grand Trunk of Canada and the Victoria Bridge at Montreal with Brassey and Betts', 'Built a railway in the Crimea for the army in 1855, for which he was made a baronet'],
    scandals: ['His firm\'s finance of the London, Chatham and Dover by contractors\' paper ended in its failure in 1866'],
  },
  {
    id: 'denison',
    born: '29 January 1787, Leeds',
    died: '24 May 1874, Doncaster',
    roads: ['London and York', 'Great Northern'],
    paragraphs: [
      'Edmund Beckett Denison was a banker\'s son, a Yorkshire landowner and the member for the West Riding. In 1844 he took up the scheme for a direct line from London to York by Peterborough and Doncaster, which would take the York traffic from Hudson\'s roundabout route by Derby.',
      'The bill was the greatest fight of the mania. Hudson opposed it in committee for two sessions and it cost more than half a million pounds to pass. It became the Great Northern Railway in 1846, and Denison was its chairman for nearly twenty years.',
    ],
    accomplishments: ['Carried the London and York bill through Parliament in 1846', 'Brought the Great Northern into King\'s Cross in 1852'],
    scandals: ['Presided over the board when the Great Northern\'s registrar, Leopold Redpath, was found in 1856 to have forged a quarter of a million pounds of stock'],
  },
];

export const BRITISH_FIGURES: Figure[] = [
  {
    scenario: MANIA, id: 'brunel', name: 'Isambard Kingdom Brunel', role: 'Engineer of the Great Western',
    born: '9 April 1806, Portsmouth', died: '15 September 1859, London',
    roads: ['Great Western', 'Bristol and Exeter', 'South Devon', 'Taff Vale', 'South Wales'],
    paragraphs: [
      'The son of the French engineer Marc Brunel, he worked on his father\'s Thames Tunnel and was appointed engineer of the Great Western at twenty-seven. He laid it on a gauge of seven feet and a quarter inch for speed and steadiness, and built it as near level as he could, through the Box Tunnel and across the Thames at Maidenhead on the flattest brick arches in the world.',
      'He built the South Devon as an atmospheric railway, pulled by pistons in a pipe, which failed within a year, and the steamships Great Western, Great Britain and Great Eastern, each the largest in the world when launched.',
    ],
    accomplishments: ['Built the Great Western from London to Bristol, opened in 1841', 'Built the Clifton Suspension Bridge and the Royal Albert Bridge at Saltash'],
    scandals: ['The atmospheric railway cost the South Devon\'s shareholders nearly half a million pounds'],
  },
  {
    scenario: MANIA, id: 'r-stephenson', name: 'Robert Stephenson', role: 'Engineer of the London and Birmingham',
    born: '16 October 1803, Willington Quay, Northumberland', died: '12 October 1859, London',
    roads: ['London and Birmingham', 'Chester and Holyhead', 'York, Newcastle and Berwick', 'Norfolk'],
    paragraphs: [
      'George Stephenson\'s son, he built the Rocket in his father\'s works at Newcastle in 1829 and the London and Birmingham, the greatest engineering work of its time, at twenty-nine. He was engineer to Hudson\'s lines north of York and to dozens of others in the mania.',
      'His Britannia Bridge carried the Chester and Holyhead over the Menai Strait in iron tubes, and his High Level Bridge took the line across the Tyne at Newcastle.',
    ],
    accomplishments: ['Built the London and Birmingham, opened in 1838', 'Built the Britannia Bridge over the Menai Strait and the Royal Border Bridge at Berwick'],
    scandals: ['Was a director and engineer of lines whose shares he dealt in during the mania, as most engineers were'],
  },
  {
    scenario: MANIA, id: 'brassey', name: 'Thomas Brassey', role: 'Railway contractor',
    born: '7 November 1805, Buerton, Cheshire', died: '8 December 1870, St. Leonards',
    roads: ['Grand Junction', 'London and Southampton', 'Paris and Rouen', 'Lancaster and Carlisle', 'Great Northern'],
    paragraphs: [
      'A Cheshire surveyor\'s son who met Joseph Locke while supplying stone for a viaduct on the Grand Junction, and built railways for him for the rest of his life. At his death he had built one mile in every twenty of the railways of the world.',
      'He worked through sub-contractors and gangers he trusted, paid his navvies in money rather than truck, and was said never to have broken his word on a contract.',
    ],
    accomplishments: ['Built the Paris and Rouen with English navvies in 1841 to 1843', 'Built the Lancaster and Carlisle over Shap in two years'],
    scandals: [],
  },
  {
    scenario: MANIA, id: 'huish', name: 'Mark Huish', role: 'Manager of the Grand Junction and the North Western',
    born: '1808, Nottingham', died: '18 January 1867, Bonchurch, Isle of Wight',
    roads: ['Glasgow, Paisley and Greenock', 'Grand Junction', 'London and North Western'],
    paragraphs: [
      'A captain of the East India Company\'s army who became secretary of the Glasgow, Paisley and Greenock and in 1841 of the Grand Junction. He was the first great professional manager of a railway, a master of statistics and of the treaty, the rate agreement and the threat.',
      'As general manager of the London and North Western from 1846 he held the company\'s traffic against all comers by a web of agreements with its neighbors, until the Great Northern and his own board broke him in 1858.',
    ],
    accomplishments: ['Wrote the first papers on depreciation and costing for a railway', 'Kept the North Western the most profitable large company in the kingdom for a decade'],
    scandals: ['Ran the "Euston Square Confederacy", a ring of companies to keep the Great Northern out of the North West'],
  },
  {
    scenario: MANIA, id: 'g-stephenson', name: 'George Stephenson', role: 'The father of railways',
    born: '9 June 1781, Wylam, Northumberland', died: '12 August 1848, Tapton House, Chesterfield',
    roads: ['Stockton and Darlington', 'Liverpool and Manchester', 'Grand Junction', 'North Midland', 'Manchester and Leeds'],
    paragraphs: [
      'A colliery engine-wright who could not read until he was eighteen, he built his first locomotive at Killingworth in 1814 and the Stockton and Darlington and the Liverpool and Manchester after it. His gauge of four feet eight and a half inches, the width of the colliery waggonways, became the standard of the world.',
      'In the mania he lent his name to many schemes and his work to few. He spent his last years among his collieries and limeworks at Clay Cross and his hothouses at Tapton.',
    ],
    accomplishments: ['Engineer of the Liverpool and Manchester, the first modern railway', 'Built the North Midland and the Manchester and Leeds'],
    scandals: [],
  },
];

const chain = (...ids: string[]): [string, string][] => ids.slice(1).map((id, i) => [ids[i]!, id]);

const LNW_1838 = [...chain('london', 'rugby', 'coventry', 'birmingham', 'wolverhampton', 'stafford', 'crewe', 'newton', 'liverpool'), ...chain('newton', 'manchester')];
const LNW_1846 = [...LNW_1838, ...chain('manchester', 'stockport', 'crewe'), ...chain('crewe', 'chester'), ...chain('newton', 'wigan', 'preston')];
const LNW_1850 = [...LNW_1846, ...chain('rugby', 'stafford'), ...chain('preston', 'lancaster', 'kendal', 'carlisle'), ...chain('chester', 'bangor', 'holyhead'), ...chain('stafford', 'stoke')];

const GW_1841 = chain('london', 'reading', 'swindon', 'bath', 'bristol');
const GW_1845 = [...GW_1841, ...chain('reading', 'oxford'), ...chain('swindon', 'gloucester'), ...chain('bristol', 'taunton', 'exeter')];
const GW_1852 = [...GW_1845, ...chain('oxford', 'birmingham', 'wolverhampton'), ...chain('gloucester', 'cardiff', 'swansea'), ...chain('exeter', 'plymouth')];

const MID_1844 = [...chain('rugby', 'leicester', 'derby', 'chesterfield', 'sheffield', 'normanton', 'leeds'), ...chain('derby', 'nottingham'), ...chain('derby', 'birmingham')];
const MID_1846 = [...MID_1844, ...chain('birmingham', 'cheltenham', 'gloucester', 'bristol'), ...chain('nottingham', 'lincoln')];

export const BRITISH_RAIL_HISTORIES: RailHistory[] = [
  {
    scenario: MANIA, id: 'lnwr', name: 'London and North Western', began: '1830, as the Liverpool and Manchester, amalgamated 1846',
    people: ['George Carr Glyn', 'John Moss', 'Mark Huish', 'Richard Moon'],
    paragraphs: [
      'Three companies made it. They were the London and Birmingham, Robert Stephenson\'s line out of Euston, the Grand Junction, which had absorbed the Liverpool and Manchester in 1845, and the Manchester and Birmingham. They joined in July 1846 as the London and North Western, the largest joint-stock company in the world.',
      'Under Captain Huish it held the traffic from London to Lancashire and the Scottish border against every rival, and with the Lancaster and Carlisle and the Caledonian it made the West Coast route to Glasgow. It called itself the Premier Line.',
    ],
    milestones: [['1830', 'The Liverpool and Manchester opens'], ['1837', 'The Grand Junction opens, Birmingham to Newton'], ['1838', 'The London and Birmingham opens throughout'], ['1846', 'The London and North Western is formed'], ['1847', 'The Trent Valley line opens, Rugby to Stafford'], ['1850', 'The Britannia Bridge opens the Irish Mail route to Holyhead']],
    eras: [
      { year: 1838, title: 'London to Lancashire', note: 'The London and Birmingham and the Grand Junction, meeting at Birmingham.', links: LNW_1838 },
      { year: 1846, title: 'The amalgamation', note: 'With the Manchester and Birmingham and the lines to Chester and Preston.', links: LNW_1846 },
      { year: 1850, title: 'The Premier Line', note: 'The Trent Valley, the line over Shap to Carlisle, and the Chester and Holyhead.', links: LNW_1850 },
    ],
  },
  {
    scenario: MANIA, id: 'gwr', name: 'Great Western', began: '1835',
    people: ['I. K. Brunel', 'Charles Russell', 'Charles Saunders', 'Daniel Gooch'],
    paragraphs: [
      'Bristol merchants promoted it to win back their trade from Liverpool, and Brunel built it on the broad gauge from Paddington to Temple Meads, opened in 1841. The Bristol and Exeter and the South Devon carried the broad gauge on to Plymouth, and allied companies to Gloucester, Oxford and South Wales.',
      'The Gauge Act of 1846 left it an island of broad gauge in a narrow-gauge kingdom. It fought on into Birmingham and Wolverhampton, and laid a third rail for narrow-gauge trains from the 1860s. The last broad-gauge train ran in May 1892.',
    ],
    milestones: [['1838', 'Paddington to Maidenhead opens'], ['1841', 'Opened throughout to Bristol, through the Box Tunnel'], ['1844', 'The Bristol and Exeter reaches Exeter'], ['1846', 'The Gauge Act'], ['1852', 'The broad gauge reaches Birmingham'], ['1892', 'The broad gauge is abolished']],
    eras: [
      { year: 1841, title: 'Paddington to Bristol', note: 'Brunel\'s main line, on seven feet and a quarter inch.', links: GW_1841 },
      { year: 1845, title: 'The broad-gauge country', note: 'With the Bristol and Exeter, the line to Gloucester and the Oxford branch.', links: GW_1845 },
      { year: 1852, title: 'North and west', note: 'To Birmingham by Oxford, to Plymouth, and through South Wales to Swansea.', links: GW_1852 },
    ],
  },
  {
    scenario: MANIA, id: 'midland', name: 'Midland', began: '1839, as the Midland Counties, amalgamated 1844',
    people: ['George Hudson', 'John Ellis', 'James Allport'],
    paragraphs: [
      'The North Midland, the Midland Counties and the Birmingham and Derby Junction met at Derby and fought each other for the traffic between London and the North. George Hudson made them one company in May 1844, and in 1845 snatched the Birmingham and Gloucester and the Bristol and Gloucester from under the nose of the Great Western, carrying the narrow gauge to Bristol.',
      'After Hudson\'s fall John Ellis and James Allport made it the best-run railway in England. It reached London on its own rails in 1868, at St. Pancras.',
    ],
    milestones: [['1839', 'The Midland Counties opens'], ['1844', 'The Midland Railway is formed'], ['1845', 'The Bristol and Birmingham lines are leased'], ['1846', 'Nottingham to Lincoln opens'], ['1849', 'Hudson resigns'], ['1868', 'St. Pancras opens']],
    eras: [
      { year: 1844, title: 'The amalgamation', note: 'Three companies meeting at Derby, joined as one.', links: MID_1844 },
      { year: 1846, title: 'To Bristol and Lincoln', note: 'The narrow gauge carried to Bristol, and a branch to Lincoln.', links: MID_1846 },
    ],
  },
];
