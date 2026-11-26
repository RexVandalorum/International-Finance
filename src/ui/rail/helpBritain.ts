import type { HelpEntry, HelpTopic } from './help';

// The notes behind the question marks in a game of the Railway Mania: what
// the thing was in Britain in the forties. Where the game works differently
// here, the note on the game is replaced as well.

export const BRITISH_HELP: Partial<Record<HelpTopic, Partial<HelpEntry>>> = {
  shares: { history: 'Railway shares were sold in instalments: you paid a deposit for scrip and the company called the rest as it built. In 1845 the newspapers carried pages of new schemes every week, and clerks, curates and widows bought scrip they could never pay up.' },
  margin: { history: 'Brokers lent on railway scrip at the height of the Mania. When the calls came in 1846 and 1847, men who had bought on credit had to sell, and the prices of even the best lines fell by half.' },
  notoriety: { history: 'Hudson was the most famous man in England in 1845 and its most notorious in 1849, when the shareholders\' committees found what he had done with their money. Thackeray, Punch and the Times made the Railway King a byword.' },
  gazette: { history: 'The Railway Times, Herapath\'s Railway Journal and the Railway Chronicle carried prospectuses, share lists and gossip, and lived on the advertising of new schemes. In the autumn of 1845 they printed supplements to fit them all.' },
  bonds: { history: 'British railways borrowed on debentures, limited by their Acts to a third of their share capital. The rest of the money came from calls on the shareholders, which is why the calls of 1846 and 1847 drained the country of cash.' },
  newTrack: { history: 'Britain\'s lines were built to a high standard, level and straight, with stone viaducts, long tunnels and costly land. They cost three or four times as much a mile as an American road.' },
  construction: { history: 'In 1847 some two hundred and fifty thousand navvies were at work on British railways, more men than in the Army. They lived in huts along the line and frightened the villages they passed.' },
  improve: { history: 'Most British main lines were built with two tracks from the start. Rails grew heavier through the forties as engines grew faster.' },
  plant: { history: 'The engines of 1844 weighed twelve to fifteen tons and drew a hundred tons of goods, or a dozen carriages. The London and Birmingham changed engines at Wolverton, halfway, and every line stopped for coke and water. Gooch\'s broad-gauge singles, Stephenson\'s long-boiler engines and Crampton\'s expresses came out one after another in the Mania years, and the electric telegraph went up beside the main lines from 1845.' },
  gauge: { history: 'Brunel laid the Great Western on seven feet and a quarter inch; everyone else used the four feet eight and a half of the Northumbrian colliery lines. Where they met at Gloucester in 1844, goods had to be moved from wagon to wagon, and the Gauge Act of 1846 kept the narrow gauge for new lines.' },
  works: { history: 'Companies built goods sheds, engine works and coal drops, and the great ones built towns: Swindon for the Great Western, Crewe for the Grand Junction, Wolverton for the London and Birmingham.' },
  infrastructure: { history: 'The termini of the forties, Euston with its Doric arch, the Curzon Street station at Birmingham and Newcastle Central, were built to be admired.' },
  charter: {
    title: 'A new railway',
    game: 'Promote a company of your own, sell its scrip and build from nothing. Every line in Britain needs its own Act of Parliament: the bill goes before a committee of members, rivals oppose it with counsel and engineers, and your notoriety and lobbying weigh in the vote.',
    history: 'In the session of 1846 Parliament passed two hundred and seventy railway Acts, for more than four thousand miles. A bill cost thousands in fees before a sod was cut, and many a line was promoted only to be sold to the company it threatened.',
  },
  shell: { history: 'Hudson sold his own iron and land to the companies he chaired at his own prices, and paid himself in shares. The committees of 1849 made him pay back much of it.' },
  press: { history: 'The railway papers lived on the advertisements of the schemes they puffed. The Times stood against the Mania from the summer of 1845, and was blamed for the fall.' },
  merger: { history: 'The great companies were made by amalgamation: the Midland in 1844 from three, the London and North Western in 1846 from three more. Hudson leased lines at guaranteed dividends that their earnings could not pay.' },
  ownership: { history: 'A British railway belonged to its proprietors, who elected the directors at the half-yearly meetings. The great Liverpool and Manchester shareholders, the Liverpool party, held seats on board after board.' },
  annualMeeting: { history: 'British companies met their shareholders every half-year. Hudson\'s meetings at York were famous for voting him what he asked and asking him nothing.' },
  labor: { history: 'English railway servants worked in uniform under near-military discipline, often twelve hours or more, and were fined for lateness and dismissed without appeal. Engine drivers struck several lines in the late 1840s, and were replaced from other companies\' sheds. The Amalgamated Society of Railway Servants, for every grade, was founded in 1871.' },
  officers: { history: 'The railway companies made a new profession of management. Mark Huish of the North Western and Captain Laws of the Manchester and Leeds ran lines larger than any business in the country.' },
  board: { history: 'Boards met weekly, often in the company\'s London offices. Many directors sat on a dozen boards and knew little of any of them.' },
  loans: { history: 'Bankers lent to men of standing on their shares and their names. The Bank Charter Act of 1844 made money tighter when gold left the country, and in October 1847 the banks stopped lending at all.' },
  running: { history: 'Gladstone\'s Railway Act of 1844 made every company run one cheap train a day each way, third class, at a penny a mile, with a roof. The Parliamentary trains made a new public of the poor.' },
  shortSelling: { history: 'Dealing for the account let a man sell what he did not have and settle a fortnight later. The bears made fortunes in the autumn of 1845 and again in 1847.' },
  treasuryStock: { history: 'A British railway could not buy its own shares without an Act allowing it, and few had one.' },
  expenses: { history: 'Companies reported their half-yearly working expenses under maintenance of way, locomotive power, carriage and wagon repairs, traffic charges and general charges. Coke, not coal, was burned until the 1850s, under Acts that forbade engines to make smoke.' },
  capital: { history: 'A share of a hundred pounds was paid up in calls of five or ten pounds at a time. Hudson\'s lines paid dividends out of capital, which kept the price high and the shareholders quiet until 1849.' },
  pools: { history: 'The Railway Clearing House, set up in 1842, divided the takings of through traffic among the companies. The great companies made treaties to share districts, and broke them.' },
  lobbyist: {
    game: 'A parliamentary agent who works your bills through Westminster. Spend on him each month and point him at the committees; his friends vote your way on your bills, against your rivals\' and on the laws that touch you.',
    history: 'The parliamentary agents of Great George Street made fortunes in the session of 1846. Members who sat on railway committees were dined, retained and, now and then, allotted scrip.',
  },
  debates: {
    title: 'Before Parliament',
    game: 'Bills now before Parliament that touch the railways, and the private bills for new lines. Lobby for or against them; the vote comes on its day, and the law that passes changes the game for every company.',
    history: 'Private bills were heard by committees of members who sat like judges, heard counsel and examined engineers. In 1846 so many came that the House had to sit in a dozen committees at once.',
  },
  legislatures: {
    title: 'Parliament',
    game: 'One box for Parliament and one each for the committees on English, Welsh and Scottish bills: how friendly each is to the railways, a line for your influence there, and any bill coming up. Click a box for its people, its chairmen and what your money can do there.',
    history: 'The Board of Trade under Dalhousie reported on every railway bill in 1845, but Parliament took no notice and threw its railway department over within the year.',
  },
  congress: {
    title: 'Parliament',
    game: 'Lords and Commons together, which can pass laws that bind every line in the country.',
    history: 'More than a hundred members of the Commons were railway directors in 1845. Hudson himself sat for Sunderland from 1845 to 1859.',
  },
  law: { history: 'The shareholders\' committees of 1849 found what Hudson had done, and his companies sued him in Chancery for years. A debtor could be held in the Queen\'s Bench prison, and many fled to Boulogne.' },
  fortune: { history: 'A man with a hundred thousand pounds was rich, and with a million was one of the richest in England. Hudson was said to be worth more than half a million in 1845.' },
  backgrounds: { history: 'The Mania drew money from every class: country gentlemen, City men, Liverpool merchants, Quaker bankers, and the clerks and curates who put their savings into scrip.' },
  exchange: {
    game: 'What your own money can buy besides railway shares: Consols and foreign stocks, the shares of the canals, docks, gas and steamship companies, and the produce of the world on the London market. Prices move with the harvest, the money market and the news.',
    history: 'Consols were the safe money of the country, paying three per cent. Foreign loans, the Spanish and Mexican especially, had ruined their buyers in the twenties and still traded at a fraction of their face.',
  },
  broker: { history: 'Railway shares were first dealt in Liverpool, Manchester and Leeds, where new stock exchanges were opened in 1844 and 1845. The London house was slower to take them up.' },
  orders: { history: 'Brokers took orders to buy or sell at a price, and jobbers made the market in the House.' },
  conditions: { history: 'The bad harvests of 1845 and 1846, the Irish famine and the repeal of the Corn Laws sent grain prices up and gold out of the country, and the railway calls took what was left.' },
  barons: { history: 'Hudson, Glyn, the Liverpool party, the Great Western men and the contractors Brassey and Peto between them built and ran most of the railways of Britain.' },
  ship: { history: 'Through traffic between companies was settled by the Railway Clearing House, which worked out the share of each line in every journey.' },
  family: { history: 'A man made in trade married into the gentry if he could, and his children were brought up not to mention where the money came from.' },
  home: {
    game: 'The town you live in. The committees on the bills of your own country, English, Welsh or Scottish, are a little kinder to a man who lives there.',
    history: 'Hudson kept his house at York and a mansion at Albert Gate in Knightsbridge, where he entertained the peerage in the Season.',
  },
  spending: { history: 'The new rich bought estates, built churches and endowed schools. Peto paid for chapels; Hudson bought Newby Park and Londesborough, and sat in the House.' },
  construction_rivals: { history: 'Rival schemes were laid out to block each other: a company promoted a line through a rival\'s district to sell it, or to stop it being built.' },
  sandbox: { history: 'The sandbox plays on the American map for now.' },
  cityGrowth: {
    game: 'Every town grows by its own births, by the Irish who cross to Liverpool and the Clyde, and by country people coming to the mill towns and the ports. The traffic a town sends and buys grows with its people, and a little faster as trade per head rises. The towns keep to their census figures on average, with the famine years of 1847 to 1849 bringing the Irish over in hundreds of thousands. Railways draw people: a town gains newcomers for each line more than it had when the game opened, a town the railway reaches for the first time booms, and one no line serves grows slowly. Every January the Gazette reports the year\'s crossings and the fastest-growing towns.',
    history: 'Between 1841 and 1851 Liverpool grew from 286,000 to 376,000 and Bradford by half again; Birkenhead tripled, and Crewe, a village of 800 when the Grand Junction chose it for its works, had 4,600 people ten years later. Bath, Norwich and the cathedral towns hardly grew at all.',
  },
};
