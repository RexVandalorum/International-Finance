import { INTEREST } from './era';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Sixty-six years of British history as a railwayman read of it, from the
// Chartists to the week the Government took the railways over. The lines open,
// join and are founded on their own calendar (scenarios/britishCalendar.ts),
// and Mr. Hudson's fall is told there and in the committees. This is the world
// around them: panics, wars, laws, accidents and strikes.

export interface BritishEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

/** Business and the market, pushed toward a level for some months. */
function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

/** What a piece of news does to the shares of the lines it is about. */
function hit(state: RailGameState, by: number, ...roads: string[]): void {
  for (const id of roads) {
    const c = state.companies[id];
    if (c) c.price = Math.max(1, Math.round(c.price * by * 8) / 8);
  }
}

/** The lines with a train to run. */
const running = (state: RailGameState) => worldOf(state).scenario.railroads.length ? [...worldOf(state).network.railroads.values()].filter((r) => r.segments.length > 0 && state.companies[r.id]) : [];
const milesOf = (r: { segments: { miles: number }[] }) => r.segments.reduce((t, s) => t + s.miles, 0);

/** Pay every line so much for each mile it works, or charge it. */
function perMile(state: RailGameState, sum: number): void {
  for (const r of running(state)) state.companies[r.id]!.treasury += Math.round(milesOf(r) * sum);
}

/** Lines that serve any of these towns. */
const serving = (state: RailGameState, ...towns: string[]) => running(state).filter((r) => r.segments.some((s) => towns.includes(s.from) || towns.includes(s.to))).map((r) => r.id);

/** A crash of the money market. */
function crash(state: RailGameState, market: number, economy: number, crunch: number): void {
  state.market *= market;
  state.economy = Math.max(0.74, state.economy - economy);
  state.creditCrunch = Math.max(state.creditCrunch, crunch);
  if (state.cycle) Object.assign(state.cycle, { strain: 0.05, warned: -1 });
}

const at = (id: string, year: number, month: number, run: BritishEvent['run']): BritishEvent => ({ scenario: INTEREST, id, year, month, run });
/** News and nothing else. */
const say = (id: string, year: number, month: number, text: string, kind: RailNews['kind'] = 'event'): BritishEvent => at(id, year, month, (_s, news) => void news.push({ kind, text }));

export const BRITISH_TIMELINE: BritishEvent[] = [
  at('gb-paris', 1848, 2, (s, news) => {
    s.market *= 0.95;
    news.push({ kind: 'event', text: 'Revolution in Paris. King Louis-Philippe lands at Newhaven as Mr. Smith, with his whiskers shaved, and the English drivers and platelayers on the French railways are driven out after him. The City sells first and reads the telegrams afterward.' });
  }),
  say('gb-chartists', 1848, 4, 'The Chartists meet on Kennington Common with their petition. The Duke of Wellington has the bridges held, the railway companies have given the Government their telegraph wires, and a hundred and fifty thousand special constables are sworn in. It rains, and the crowd goes home.', 'politics'),
  say('gb-stephenson-dies', 1848, 8, 'George Stephenson is dead at Tapton House, at sixty-seven. He could not read until he was eighteen. There are five thousand miles of railway in the country and he lived to call most of them too steep.'),
  at('gb-prance', 1849, 2, (s, news) => {
    hit(s, 0.9, 'york-newcastle-berwick', 'york-north-midland', 'midland', 'eastern-counties');
    news.push({ kind: 'scandal', text: 'At the York, Newcastle and Berwick\'s meeting a Mr. Prance of the Stock Exchange asks why the company paid so far above the market for some thousands of shares, and who it was that sold them. It was Mr. Hudson. He says that he may have made a mistake. There is to be a committee.' });
  }),
  say('gb-navigation', 1849, 6, 'The Navigation Acts are repealed after two hundred years. Any ship of any flag may bring anything to a British port, and the railways that end at a quay are pleased to hear it.', 'politics'),
  say('gb-high-level', 1849, 9, 'The Queen opens the High Level Bridge at Newcastle, trains above and carts below, a hundred and twenty feet over the Tyne. Mr. Hudson, who began it, was not asked to come.'),
  say('gb-britannia', 1850, 3, 'The first line of tubes is through the Britannia Bridge, and trains run over the Menai Strait. Each of the great tubes was floated out on the tide and lifted a hundred feet by a press. The Irish Mail will run to the ship\'s side.'),
  say('gb-abandonment', 1850, 8, 'The Abandonment of Railways Act is law. A company that cannot build a line it was authorized to build may ask the Commissioners to let it off, have its deposits back and pay the landowners for their trouble. There is a queue.', 'politics'),
  at('gb-exhibition', 1851, 5, (s, news) => {
    trend(s, 1.04, 1.05, 8);
    news.push({ kind: 'event', text: 'The Queen opens the Great Exhibition in a palace of glass in Hyde Park. The companies are fighting for the excursion trade, and the fare from Leeds to London and back comes down to five shillings. By October six million tickets have been taken, and half the people of the North have seen the capital.' });
  }),
  at('gb-gold', 1852, 9, (s, news) => {
    trend(s, 1.05, 1.06, 18);
    s.creditCrunch = 0;
    news.push({ kind: 'finance', text: 'Gold is coming from Ballarat and California by every packet, and the Bank has more of it than it can count. Its rate stands at two percent. The bad years are over, and men who swore in 1847 never to look at a railway are looking.' });
  }),
  at('gb-crimea', 1854, 3, (s, news) => {
    s.market *= 0.93;
    trend(s, 0.99, 0.95, 20);
    news.push({ kind: 'event', text: 'England is at war with Russia for the first time in the Queen\'s reign. Consols fall to eighty-six, wheat goes up, and the Guards leave from Waterloo with a band.' });
  }),
  say('gb-cardwell', 1854, 7, 'Mr. Cardwell\'s Railway and Canal Traffic Act passes. Every company must carry its neighbor\'s traffic fairly and favor no trader above another, and a man who thinks himself wronged may go to the Court of Common Pleas, if he can pay for it.', 'politics'),
  say('gb-gold-robbery', 1855, 5, 'Two hundredweight of gold goes from London to Paris by the South Eastern\'s night mail, and arrives as two hundredweight of lead shot. The safes were locked and nobody can say on which side of the water it was done. It will be eighteen months before a jealous woman explains it to the police.', 'scandal'),
  say('gb-limited', 1855, 8, 'Limited liability is law. A man may now put a hundred pounds into a company and lose a hundred pounds, where before he could lose his house. The Times says that it is the ruin of commercial honor. The attorneys are printing forms.', 'politics'),
  at('gb-peace-1856', 1856, 3, (s, news) => {
    s.market *= 1.05;
    trend(s, 1.04, 1.03, 14);
    news.push({ kind: 'event', text: 'Peace is signed at Paris, and the bells are rung. Consols rise four points. The seven miles of railway that Mr. Peto and Mr. Brassey laid at Balaclava are sold to the Turks.' });
  }),
  at('gb-redpath', 1856, 11, (s, news) => {
    hit(s, 0.92, 'great-northern');
    const c = s.companies['great-northern'];
    if (c) c.treasury -= 240_000;
    news.push({ kind: 'scandal', railroad: 'great-northern', text: 'Leopold Redpath, the registrar of the Great Northern, kept a house in Chester Terrace, gave to every charity in London and had two hundred and fifty pounds a year. He made up the difference by adding a figure one in front of the shares he sold. The company has been paying dividends on more than two hundred thousand pounds of stock that does not exist.' });
  }),
  say('gb-mutiny', 1857, 7, 'The sepoys have risen in Bengal, and Delhi is lost. The troops for India are going down to Southampton by special train, a regiment to a night.'),
  at('gb-panic-1857', 1857, 11, (s, news) => {
    crash(s, 0.84, 0.05, 9);
    trend(s, 0.91, 0.92, 14);
    news.push({ pop: 'panic', kind: 'event', text: 'Panic. New York has suspended, the Borough Bank at Liverpool is shut, and the Western Bank of Scotland has closed a hundred branches in a day, with a mob in the Trongate. The Bank of England\'s rate is ten percent for the first time in its history. On the twelfth the Government lets it break the Act, as it did ten years ago.' });
  }),
  say('gb-stink', 1858, 6, 'It is ninety degrees in the shade and the Thames is an open sewer. The committees on railway bills sit behind curtains soaked in chloride of lime, and one is seen running with papers in one hand and a handkerchief in the other. London will have drains now.'),
  at('gb-italy', 1859, 4, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'event', text: 'France and Austria are at war over Italy. Consols lose six points in a week, fifty members of the Stock Exchange are hammered, and bank clerks form themselves into rifle volunteers.' });
  }),
  say('gb-brunel-dies', 1859, 9, 'Isambard Brunel is dead at fifty-three. They drew him over his great bridge at Saltash in May, on a couch on an open truck. Mr. Stephenson and Mr. Locke, who fought him all their lives and were his friends, will both be gone within the year.'),
  at('gb-cobden', 1860, 1, (s, news) => {
    trend(s, 1.04, 1.03, 14);
    news.push({ kind: 'politics', text: 'Mr. Cobden has signed a treaty of commerce with the Emperor of the French. Their wine and silk come in for next to nothing and our iron and cotton go out. Mr. Gladstone takes the duty off four hundred things at once.' });
  }),
  say('gb-lloyds-bonds', 1860, 6, 'Mr. J. H. Lloyd of the Temple has found a way through the law. A railway company may not borrow beyond its Act, but there is nothing to stop it from admitting under seal that it owes its contractor money. The admission can be sold. They are being called Lloyd\'s bonds, and no shareholder has yet been told about one.', 'finance'),
  at('gb-clayton', 1861, 8, (s, news) => {
    hit(s, 0.95, 'london-brighton');
    news.push({ kind: 'scandal', railroad: 'london-brighton', text: 'Three trains left Brighton in one half hour on Sunday morning. In Clayton Tunnel the second stopped, and the third ran into it in the dark. Twenty-three are dead. The signalman had been on duty for twenty-four hours, so as to have his day off.' });
  }),
  at('gb-american-war', 1862, 9, (s, news) => {
    s.economy = Math.max(0.78, s.economy - 0.04);
    trend(s, 0.96, 0.98, 14);
    hit(s, 0.88, 'lancashire-yorkshire', 'east-lancashire', 'blackburn');
    news.push({ kind: 'event', text: 'The American war has shut the cotton ports, and Lancashire has nothing to spin. A quarter of a million hands are out of work, and the soup kitchens are full from Preston to Oldham. The Lancashire lines run half empty.' });
  }),
  say('gb-metropolitan', 1863, 1, 'The Metropolitan Railway opens under the New Road, from Paddington to Farringdon Street. Thirty thousand people go down into the smoke on the first day. The Times thought it an insult to common sense, and is late to its own office because the trains are full.'),
  say('gb-international', 1863, 5, 'The International Financial Society has offered its shares and been asked for them twenty times over. It is to do for England what the Pereires\' Crédit Mobilier does in Paris, which is to find the money for things that bankers have looked at and declined. Five more like it are being printed.', 'finance'),
  at('gb-finance-boom', 1864, 5, (s, news) => {
    trend(s, 1.06, 1.1, 20);
    news.push({ kind: 'finance', text: 'There is a finance company on every corner of Lombard Street. They lend to contractors, who build railways, which pay in shares, which are lent upon. Four hundred miles were authorized last year for districts that did not know they wanted them. Old men are reminded of something.' });
  }),
  at('gb-staplehurst', 1865, 6, (s, news) => {
    hit(s, 0.95, 'south-eastern');
    news.push({ kind: 'scandal', railroad: 'south-eastern', text: 'The boat train from Folkestone runs onto a viaduct at Staplehurst where the rails have been taken up. The foreman had looked at the wrong page of the tide tables. Ten are killed. Mr. Charles Dickens climbs out of the one first-class carriage left hanging, and goes among them with brandy in his hat.' });
  }),
  at('gb-watson-overend', 1866, 1, (s, news) => {
    s.market *= 0.97;
    news.push({ kind: 'finance', text: 'Watson, Overend and Company, railway contractors, have stopped. They are no relation to the great house at the corner of Lombard Street, but the name has been read out in every bank parlor in England, and people are asking what the great house has in its safe.' });
  }),
  at('gb-savin', 1866, 2, (s, news) => {
    hit(s, 0.6, 'cambrian', 'brecon-merthyr');
    news.push({ kind: 'finance', railroad: 'cambrian', text: 'Thomas Savin is bankrupt for two millions. He was a draper at Oswestry, and built railways over half of Wales for their own shares, with a hotel by the sea at Aberystwyth for the passengers. The Joint Stock Discount Company has the shares, and a hundred and sixty thousand pounds the less.' });
  }),
  at('gb-barned', 1866, 4, (s, news) => {
    s.market *= 0.96;
    news.push({ kind: 'finance', text: 'Barned\'s Bank at Liverpool has closed its doors, owing three millions and a half. It was made a limited company last year. The bears are selling the shares of every bank and finance company in Lombard Street, and it is said that Overend\'s are being offered by men who used to own them.' });
  }),
  at('gb-overend', 1866, 5, (s, news) => {
    crash(s, 0.76, 0.07, 16);
    trend(s, 0.87, 0.85, 30);
    hit(s, 0.4, 'london-chatham');
    hit(s, 0.75, 'eastern-counties', 'london-brighton', 'north-british', 'cambrian');
    hit(s, 0.88, 'great-western', 'caledonian', 'manchester-sheffield');
    news.push({ pop: 'panic', kind: 'event', text: 'Overend, Gurney and Company stops payment on Thursday the tenth, owing eleven millions. By Friday noon Lombard Street cannot be crossed for hats. Every finance company that lent on railway paper is gone, and most of the contractors with it. The Bank\'s rate is ten percent and will stay there for three months.' });
  }),
  say('gb-companies-act', 1867, 8, 'Parliament has seen a railway\'s creditors seize its engines, and does not care to see it again. By the Railway Companies Act the rolling stock cannot be touched, and a company that cannot pay may file a scheme with Chancery and go on running. In the same week a million working men are given the vote.', 'politics'),
  at('gb-abergele', 1868, 8, (s, news) => {
    hit(s, 0.96, 'london-north-western');
    news.push({ kind: 'scandal', railroad: 'london-north-western', text: 'At Abergele some wagons loaded with paraffin run away down the hill from Llandulas and meet the Irish Mail. Thirty-three people are burned past knowing. The brake was not screwed down. It is the worst thing that has happened on a British railway.' });
  }),
  say('gb-suez', 1869, 11, 'The Suez Canal is open. The Empress of the French goes through it first, with sixty-eight ships behind her. Bombay is four thousand miles nearer, and the tea clippers are the most beautiful ships ever built for a trade that has just ended.'),
  at('gb-telegraphs', 1870, 2, (s, news) => {
    perMile(s, 300);
    news.push({ kind: 'politics', text: 'The Post Office takes over the telegraphs. It has paid twenty years\' profits for them, and the railway companies, whose wires it had forgotten to count, have been paid best of all.' });
  }),
  at('gb-french-war', 1870, 7, (s, news) => {
    s.market *= 0.92;
    trend(s, 1.07, 1.05, 26);
    news.push({ kind: 'event', text: 'France has declared war on Prussia. The markets fall for a fortnight, and then the orders come. With the French works shut and the Germans in the field, the world is buying its iron and coal in England.' });
  }),
  say('gb-bank-holiday', 1871, 8, 'The first Monday of August is a holiday by Act of Parliament, Sir John Lubbock\'s idea. Nobody had told the railways how many people would come. At Fenchurch Street and Cannon Street they are taking the money through the windows, and Margate has run out of bread.'),
  say('gb-servants', 1871, 12, 'A brewer named Bass, who is also a member of Parliament, has paid for a man to go round the engine sheds and ask what hours are worked. There are guards who have been on duty for thirty hours. The railwaymen have formed a union, the Amalgamated Society of Railway Servants.'),
  at('gb-third-class', 1872, 4, (s, news) => {
    hit(s, 0.97, 'london-north-western', 'great-northern', 'great-western');
    news.push({ kind: 'building', railroad: 'midland', text: 'The Midland will carry third-class passengers by every train, at a penny a mile. The other companies hear of it on the last day of March and have till morning to decide. By the summer they have all done the same, and are astonished at what it brings in.' });
  }),
  at('gb-coal-famine', 1873, 1, (s, news) => {
    trend(s, 1.03, 1.0, 9);
    news.push({ kind: 'event', text: 'There is a coal famine, with coal enough in the ground for a thousand years. Best house coal is above forty shillings in London, colliers are said to drink champagne, and a railway\'s coal bill has doubled since the war.' });
  }),
  say('gb-commission', 1873, 7, 'Three Railway Commissioners are to sit at Westminster and hear anyone with a complaint about a rate. The companies may not join without leave either. The commissioners are a lawyer, a railwayman and a country gentleman, and are given five years to live.', 'politics'),
  say('gb-shipton', 1874, 12, 'On Christmas Eve a tire breaks on a third-class carriage near Shipton-on-Cherwell. The driver puts on the brakes in front and the train behind crushes it off the embankment. Thirty-four are dead. In September it was Thorpe, where two trains were sent to meet each other on one line. The coroners are asking about brakes.', 'scandal'),
  say('gb-second-class', 1875, 1, 'The Midland has abolished the second class. It has burned the boards that the poor sat on and put cushions in. The other chairmen say that Mr. Allport is pampering the lower orders and mean to resist it to the end.', 'building'),
  say('gb-jubilee-darlington', 1875, 9, 'It is fifty years since the Stockton and Darlington. Eight hundred guests dine at Darlington, among them every railway chairman in the country, and Locomotion Number One stands on the platform in new paint.'),
  at('gb-turks', 1875, 10, (s, news) => {
    s.market *= 0.97;
    trend(s, 0.96, 0.96, 26);
    news.push({ kind: 'finance', text: 'The Sultan will pay half of what he owes, and his bondholders, who know him, do not expect the half. Two hundred millions lent to Turkey is gone, much of it from vicarages. Trade has been dull since the summer and is going to be duller.' });
  }),
  say('gb-abbots-ripton', 1876, 1, 'In a snowstorm at Abbots Ripton the signals of the Great Northern are frozen at clear. The Scotch express runs into a coal train, and the Leeds express runs into the wreck. Thirteen are killed. Signals will stand at danger from now on, unless somebody pulls them off.', 'scandal'),
  at('gb-city-of-glasgow', 1878, 10, (s, news) => {
    crash(s, 0.9, 0.04, 6);
    trend(s, 0.93, 0.93, 14);
    hit(s, 0.93, 'caledonian', 'north-british', 'glasgow-ayr', 'highland', 'great-north-scotland');
    news.push({ pop: 'panic', kind: 'event', text: 'The City of Glasgow Bank shuts its doors, owing six millions more than it has. It was never limited. Every holder of a hundred pounds of its stock is called on for two thousand seven hundred and fifty more, and four in five of them are ruined. The directors are taken to prison in cabs.' });
  }),
  at('gb-tay-bridge', 1879, 12, (s, news) => {
    hit(s, 0.86, 'north-british');
    const c = s.companies['north-british'];
    if (c) c.treasury -= 250_000;
    news.push({ pop: 'disaster', kind: 'scandal', railroad: 'north-british', text: 'On the Sunday after Christmas, in a gale, the high girders of the new Tay Bridge go down into the firth with the Edinburgh mail inside them. Seventy-five people are in the train and not one is saved. Sir Thomas Bouch was knighted for the bridge in June. The wreck commissioner will find it badly designed, badly built and badly kept up.' });
  }),
  at('gb-great-snow', 1881, 1, (s, news) => {
    for (const id of ['great-western', 'south-western', 'south-devon', 'cornwall', 'bristol-exeter']) {
      const c = s.companies[id];
      if (c) c.treasury -= 40_000;
    }
    news.push({ kind: 'event', text: 'The greatest snowstorm of the century. Fifty-one of the Great Western\'s passenger trains are buried where they stand, there is a drift of fourteen feet on the line at Dartmouth, and the milk for London is eaten by those who find it.' });
  }),
  at('gb-tunnel', 1882, 8, (s, news) => {
    hit(s, 0.95, 'south-eastern');
    news.push({ kind: 'politics', railroad: 'south-eastern', text: 'The Government has stopped Sir Edward Watkin\'s tunnel to France. He is more than a mile out from Shakespeare Cliff, through dry gray chalk, and has given lunch to everybody of consequence at the far end. Sir Garnet Wolseley told the committee that two thousand men might seize the other end in the night, dressed as tourists.' });
  }),
  say('gb-cheap-trains', 1883, 8, 'The Cheap Trains Act takes the passenger duty off fares of a penny a mile or less. In return the companies must run workmen\'s trains where the Board of Trade tells them to. Whole suburbs will be built on the strength of a twopenny ticket from Edmonton.', 'politics'),
  at('gb-unemployed', 1886, 2, (s, news) => {
    trend(s, 0.94, 0.96, 18);
    news.push({ kind: 'event', text: 'The unemployed meet in Trafalgar Square and go home by way of Pall Mall, breaking the windows of the clubs. Prices have been falling for a dozen years, farms in Essex are let for nothing, and a royal commission is sitting on the depression of trade.' });
  }),
  say('gb-severn-tunnel', 1886, 9, 'Goods trains go through the Severn Tunnel. It is four miles long and took fourteen years, and at one time a spring broke in and drowned the whole of it. It takes six great pumps to keep the river out. Mr. Walker the contractor paid for a chapel for the men and a hospital, and needed both.', 'building'),
  say('gb-race-1888', 1888, 8, 'The companies are racing one another to Edinburgh. It took nine hours to King\'s Cross or Euston in May, eight in July, and seven and a half this week. Crowds wait at Preston to see the engines changed. Nobody will say that it is a race, and everyone has a bet on it.', 'building'),
  at('gb-armagh', 1889, 6, (s, news) => {
    perMile(s, -120);
    news.push({ kind: 'scandal', text: 'A Sunday school excursion from Armagh sticks on a hill, and the back half of the train is uncoupled and left on the slope with stones behind the wheels. Eighty die, a third of them children. In ten weeks Parliament has done what it had put off for twenty years. Every line must have the block, the lock and the continuous brake, and must pay for them.' });
  }),
  say('gb-forth-bridge', 1890, 3, 'The Prince of Wales drives the last rivet of the Forth Bridge, which is gilded, and says that it is the last because it is raining. There are six and a half million others. The bridge has cost three millions and fifty-seven lives, and after the Tay nobody meant it to look anything but strong.', 'building'),
  at('gb-baring', 1890, 11, (s, news) => {
    crash(s, 0.89, 0.03, 6);
    trend(s, 0.95, 0.94, 18);
    news.push({ pop: 'panic', kind: 'event', text: 'Baring Brothers cannot meet its bills. The house that lent to kings has twenty-one millions out and most of it in the drains of Buenos Ayres. The Governor of the Bank has gone round the City in a cab with a list, and by Saturday it is guaranteed, and the public learns of the panic on the day that there is not going to be one.' });
  }),
  at('gb-last-broad', 1892, 5, (_s, news) => news.push({ pop: 'gaugeDay', kind: 'building', text: 'The last broad gauge train for Penzance leaves Paddington on Friday the twentieth, and people put pennies on the line for it to run over. By Monday morning four thousand men have moved one hundred and seventy miles of rail two feet four and a quarter inches to the left. At Swindon there are fifteen miles of engines waiting to be broken up.' })),
  at('gb-coal-lockout', 1893, 9, (s, news) => {
    s.economy = Math.max(0.78, s.economy - 0.03);
    trend(s, 0.95, 0.96, 7);
    hit(s, 0.93, 'midland', 'manchester-sheffield', 'lancashire-yorkshire', 'south-yorkshire', 'hull-barnsley');
    news.push({ kind: 'event', text: 'Three hundred thousand miners in the Midlands and the North are locked out over a quarter of their wages. The coal trains have stopped. At Featherstone the soldiers fire on a crowd, and two men who were only looking on are killed.' });
  }),
  say('gb-rates-frozen', 1894, 8, 'The companies revised their rates at the New Year of 1893, as they were told to, and put every one of them up to the limit. By a new Act no rate may go higher than it stood in 1892 unless the company can prove it reasonable, and the court does not find anything reasonable. The price of carrying goods in Britain is fixed, whatever happens to the price of coal and men.', 'politics'),
  say('gb-race-1895', 1895, 8, 'Racing again, and this time to Aberdeen. The night trains from Euston and King\'s Cross come together at Kinnaber Junction, where whoever is offered first goes first. On the last night the West Coast does five hundred and forty miles in eight hours and thirty-two minutes, with the passengers holding on to the seats.', 'building'),
  say('gb-motor-cars', 1896, 11, 'A motor car need no longer have a man walking in front of it. Thirty of them set out from the Metropole Hotel for Brighton, in the rain. It is said that one of those that finished had come by train.', 'politics'),
  at('gb-diamond-jubilee', 1897, 6, (s, news) => {
    trend(s, 1.04, 1.05, 16);
    news.push({ kind: 'event', text: 'The Queen has reigned for sixty years. Premiers and princes ride behind her to St. Paul\'s, and the trains bring in a million people to see it. Consols stand at a hundred and twelve, railway ordinary stocks have never been so high, and they never will be again.' });
  }),
  at('gb-boer-war', 1899, 10, (s, news) => {
    s.market *= 0.94;
    trend(s, 1.02, 0.95, 24);
    news.push({ kind: 'event', text: 'War in South Africa. The South Western takes the Army Corps down to Southampton, a train every ten minutes and not one late, which is more than can be said for anything else in the campaign.' });
  }),
  say('gb-queen-dies', 1901, 1, 'The Queen is dead at Osborne. Her coffin crosses the Solent between two lines of battleships, and the train from Gosport is ten minutes late away and is told that the King does not like to wait. It touches eighty on the way to Victoria, with two emperors aboard.'),
  at('gb-taff-vale', 1901, 7, (s, news) => {
    hit(s, 1.03, 'taff-vale');
    news.push({ kind: 'politics', railroad: 'taff-vale', text: 'The House of Lords has found that a trade union can be sued for what its members do. The Taff Vale will have twenty-three thousand pounds from the railwaymen for last summer\'s strike. Its general manager, Mr. Beasley, has been given a dinner. The unions have begun to give their money to the Labour party.' });
  }),
  say('gb-truro', 1904, 5, 'A mail special from Plymouth with American gold in the vans comes down Wellington bank behind the City of Truro. A Mr. Rous-Marten, who has a stopwatch, makes it a hundred and two miles an hour. The Great Western asks him not to say so in print, in case it frightens anyone.', 'building'),
  say('gb-trade-disputes', 1906, 12, 'The new Parliament has given the unions back what the judges took away. A union cannot be sued for a strike, and its pickets may stand at your gates and be persuasive.', 'politics'),
  at('gb-1907', 1907, 11, (s, news) => {
    s.market *= 0.92;
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    trend(s, 0.96, 0.95, 14);
    news.push({ kind: 'politics', text: 'New York is in a panic and the Bank\'s rate is seven percent, the highest since 1873. In the same week the railwaymen vote to strike, and Mr. Lloyd George of the Board of Trade keeps the chairmen in one room and the union in another until both have signed. There will be conciliation boards on every line. The chairmen still have not had to meet a union man.' });
  }),
  at('gb-budget', 1909, 4, (s, news) => {
    s.market *= 0.97;
    news.push({ kind: 'politics', text: 'Mr. Lloyd George has spoken for four hours and a half on his Budget. There is to be a supertax on incomes over five thousand a year and a duty on land, to pay for old people\'s pensions and battleships. The dukes are giving up their subscriptions to football clubs.' });
  }),
  say('gb-king-dies', 1910, 5, 'King Edward is dead. Nine kings ride behind him to Paddington, and it is the last time that so many of them will be on speaking terms.'),
  at('gb-strike-1911', 1911, 8, (s, news) => {
    for (const r of running(s)) {
      const c = s.companies[r.id]!;
      c.strike = Math.max(c.strike ?? 0, 1);
    }
    hit(s, 0.96, ...running(s).map((r) => r.id));
    news.push({ kind: 'event', text: 'For two days in the hottest August anyone remembers there is a railway strike from one end of the country to the other. Two hundred thousand men are out. Mr. Churchill sends soldiers to the junctions, and at Llanelly they fire. It is settled on a Saturday night, and the men are told that the companies may now put a little on the rates to pay for it.' });
  }),
  at('gb-coal-strike-1912', 1912, 3, (s, news) => {
    s.economy = Math.max(0.78, s.economy - 0.05);
    trend(s, 0.97, 0.97, 5);
    hit(s, 0.94, ...serving(s, 'cardiff', 'pontypridd', 'barry', 'newcastle', 'barnsley'));
    news.push({ kind: 'event', text: 'A million miners are out, all of them at once, for five shillings a day for a man and two for a boy. Half the trains in the timetable have been taken off. In five weeks they have their minimum wage by Act of Parliament, though not the five or the two.' });
  }),
  say('gb-nur', 1913, 3, 'Three of the railway unions have become one, the National Union of Railwaymen, for everybody from the platelayer to the parcels clerk. The drivers have kept to their own. It means to talk to the miners and the dockers about all stopping together.'),
  say('gb-sarajevo', 1914, 6, 'An Archduke has been shot in Bosnia with his wife. It is a very fine weekend, the August excursions are being booked, and the news from Ireland is worse.'),
  at('gb-crisis-1914', 1914, 7, (s, news) => {
    s.market *= 0.86;
    news.push({ pop: 'panic', kind: 'event', text: 'Austria has declared war on Serbia, and one after another the exchanges of Europe have shut their doors. On Friday the thirty-first the London Stock Exchange does not open, for the first time since it had doors. The Bank\'s rate goes from four percent to ten. There are queues for gold in Threadneedle Street, all of them polite.' });
  }),
  say('gb-war', 1914, 8, 'At eleven at night on the fourth of August Britain is at war with Germany. That morning the Government had taken over the railways under an Act of 1871 that everybody had forgotten. The general managers will run them as one, from a room in Parliament Street, and each company will be paid what it earned last year. In the next fortnight they carry an army to Southampton in six hundred and seventy trains. Nobody will compete for anything again.', 'politics'),
];
