import { PLAYER } from './control';
import { prussianShare } from './crownStock';
import { GERMANY } from './era';
import type { RailGameState, RailNews } from './railGame';

// The history of Germany before there was one, from the ban on dealing in
// railroad receipts to the long slump after 1873. The hungry years, the
// revolution that emptied the exchanges, von der Heydt's twenty years at the
// ministry of trade, the founding boom of the fifties and the Hamburg crisis
// that ended it, and Bismarck. Railroads open on their own calendar
// (scenarios/germanCalendar.ts); this is the world around them.

interface GermanEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

function trend(state: RailGameState, economy: number, market: number, months: number): void {
  state.trend = { economy, market, months };
}

const at = (id: string, year: number, month: number, run: GermanEvent['run']): GermanEvent => ({ scenario: GERMANY, id, year, month, run });

export const GERMAN_TIMELINE: GermanEvent[] = [
  at('de-boom', 1844, 3, (_s, news) => {
    news.push({ kind: 'market', text: 'The Cologne and Minden subscription is filled several times over in a morning. In Berlin servants and lieutenants are buying the receipts of railroads that have not chosen their route, and selling them again by dinner.' });
  }),
  at('de-ban', 1844, 5, (s, news) => {
    s.market *= 0.9;
    trend(s, 1.0, 0.95, 12);
    news.push({ pop: 'panic', kind: 'politics', text: 'The King of Prussia forbids dealing in railroad receipts for future delivery, and no receipt may be sold on the Exchange until its shares are paid in full. Half the bargains made this spring cannot be enforced. Prices break in Berlin and are down in Cologne by the next post.' });
  }),
  at('de-weavers', 1844, 6, (_s, news) => {
    news.push({ kind: 'event', text: 'The linen weavers of Peterswaldau and Langenbielau in Silesia march on their masters\' houses and break the furniture. Soldiers fire into them and eleven are killed. A poem about it is passed from hand to hand in Berlin, where it is forbidden.' });
  }),
  at('de-pig-tariff', 1844, 9, (s, news) => {
    s.tariff = 'war';
    news.push({ kind: 'politics', text: 'The Customs Union puts a duty on pig iron for the first time, and raises the one on bar iron and rails. The furnaces in the Eifel are pleased. Every railroad that buys its rails in Wales pays the difference.' });
  }),
  at('de-money', 1845, 10, (s, news) => {
    s.market *= 0.96;
    trend(s, 1.0, 0.93, 14);
    news.push({ kind: 'market', text: 'The installments fall due. Every subscriber of last year must find his next tenth, and all of them want to borrow it in the same week. Good bills cost five percent in Berlin, and receipts are offered below what was paid on them.' });
  }),
  at('de-potatoes', 1845, 11, (_s, news) => {
    news.push({ kind: 'event', text: 'The potatoes are black in the ground from the Eifel to the Weser. It is the sickness they have had in Belgium and Ireland, and there is no other food in half the cottages of the west.' });
  }),
  at('de-royal-bank', 1846, 10, (s, news) => {
    s.creditCrunch = Math.max(0, s.creditCrunch - 4);
    news.push({ kind: 'politics', text: 'The Royal Bank becomes the Bank of Prussia. Private men may own its shares and it may print notes, but the Crown keeps the keys. The Rhinelanders wanted a bank of their own and are told this is it.' });
  }),
  at('de-union', 1846, 11, (_s, news) => {
    news.push({ kind: 'politics', text: 'Ten Prussian railroads meet in Berlin and form a union, to agree on couplings, clocks and through tickets. Within a year the others have joined and it is the Union of German Railroad Administrations. Germany has one timetable before it has one government.' });
  }),
  at('de-hunger', 1847, 4, (s, news) => {
    s.economy = Math.max(0.78, s.economy - 0.05);
    trend(s, 0.92, 0.94, 12);
    news.push({ kind: 'event', text: 'Hunger. Rye stands at three times its usual price, and in Berlin the market women\'s potato stalls are plundered for three days until the cavalry comes. The railroads carry Russian grain inland for nothing, or say they do.' });
  }),
  at('de-united-diet', 1847, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'The King wants the Eastern Railway to Königsberg and asks his United Diet to guarantee the loan. By two votes to one it refuses. A Diet that is not called every year, it says, cannot pledge the country\'s money. The King stops the works, and the half-built piers stand in the Vistula.' });
  }),
  at('de-baden-factories', 1847, 12, (s, news) => {
    s.market *= 0.96;
    s.creditCrunch = Math.max(s.creditCrunch, 5);
    news.push({ kind: 'market', text: 'The Haber bank in Karlsruhe fails, and the three greatest factories in Baden, a spinning mill, a sugar works and an engine works, cannot pay their men. The government at Karlsruhe argues over whether a state should save a business.' });
  }),
  at('de-paris', 1848, 2, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'event', text: 'Revolution in Paris. Louis-Philippe is gone and France is a republic. The news reaches Cologne by the Belgian railroad in a day, and by the end of the week every town on the Rhine is petitioning for a free press, juries and a German parliament.' });
  }),
  at('de-march', 1848, 3, (s, news) => {
    s.market *= 0.72;
    s.economy = Math.max(0.74, s.economy - 0.08);
    s.creditCrunch = Math.max(s.creditCrunch, 14);
    trend(s, 0.86, 0.86, 16);
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    news.push({ pop: 'panic', kind: 'event', text: 'Revolution. On the eighteenth two shots go off outside the palace in Berlin and by night there are barricades from the Alexanderplatz to the Linden. Three hundred are dead by morning, and the King takes off his hat to them. The Exchanges are empty, the Schaaffhausen bank cannot pay, and railroad shares are half what they were at New Year.' });
  }),
  at('de-ministry', 1848, 3, (_s, news) => {
    news.push({ kind: 'politics', text: 'The King names two railroad men to govern Prussia. Ludolf Camphausen of Cologne, who founded the Rhenish, is first minister, and David Hansemann of Aachen, who took it from him, has the finances. Hansemann tells the chamber that where money is concerned, sentiment stops.' });
  }),
  at('de-paulskirche', 1848, 5, (_s, news) => {
    news.push({ kind: 'politics', text: 'A parliament for all Germany opens in St. Paul\'s Church at Frankfurt, with bells and black, red and gold flags. It has more professors than merchants. It means to put the railroads under the Reich, when there is one.' });
  }),
  at('de-von-der-heydt', 1848, 12, (s, news) => {
    s.market *= 1.06;
    trend(s, 0.99, 1.03, 14);
    news.push({ kind: 'politics', text: 'Soldiers have closed the Prussian assembly and the King has granted a constitution of his own. The new minister of trade is August von der Heydt, a banker from Elberfeld. He thinks railroads belong to the state, and he has a list.' });
  }),
  at('de-crown-refused', 1849, 4, (s, news) => {
    s.market *= 0.97;
    news.push({ kind: 'politics', text: 'The Frankfurt parliament offers Frederick William of Prussia the crown of Germany. He will not pick up a crown out of the gutter, he says to his friends, and to the delegates he says it more politely.' });
  }),
  at('de-baden-rising', 1849, 7, (s, news) => {
    trend(s, 1.03, 1.05, 18);
    news.push({ kind: 'event', text: 'The last of it. The Baden army went over to the revolution, and the Prussians have taken it back, moving troops by railroad for the first time in a war. Rastatt surrenders on the twenty-third. Carl Schurz gets out through a sewer, and money begins to come out from under mattresses.' });
  }),
  at('de-east-voted', 1849, 12, (_s, news) => {
    news.push({ kind: 'politics', text: 'The new Prussian chamber votes the money its elders refused the King. The Eastern Railway is to go on to Danzig and Königsberg at the state\'s expense, and the bridges at Dirschau and Marienburg with it.' });
  }),
  at('de-olmutz', 1850, 11, (s, news) => {
    s.market *= 0.96;
    news.push({ kind: 'politics', text: 'Prussia and Austria call out their armies over who shall keep order in Hesse. The Prussian railroads jam in a week, with horses at one end and saddles at the other. At Olmütz Prussia gives way. The generals have learned something about timetables.' });
  }),
  at('de-mines', 1851, 5, (s, news) => {
    trend(s, 1.04, 1.05, 24);
    news.push({ kind: 'politics', text: 'A new law lets the owners of a coal mine in the Ruhr run it themselves, with the state\'s inspectors to watch and no longer to manage. Companies are formed to sink deep shafts through the marl, and every one of them will need a railroad.' });
  }),
  at('de-darmstadt', 1853, 4, (s, news) => {
    trend(s, 1.05, 1.08, 24);
    news.push({ kind: 'market', text: 'The Grand Duke of Hesse licenses the Bank of Commerce and Industry at Darmstadt, on the pattern of the new Crédit Mobilier in Paris. It means to found companies wholesale. Frankfurt laughs, and buys the shares.' });
  }),
  at('de-crimea', 1854, 3, (s, news) => {
    s.market *= 0.94;
    trend(s, 1.05, 1.02, 18);
    news.push({ kind: 'event', text: 'England and France are at war with Russia. The Baltic ports are blockaded, so Russian hemp, tallow and grain come overland through Königsberg, and the Prussian railroads have never been so full.' });
  }),
  at('de-bank-mania', 1856, 4, (s, news) => {
    s.market *= 1.05;
    trend(s, 1.05, 1.06, 12);
    if (s.cycle) s.cycle.strain = Math.max(s.cycle.strain, 0.45);
    news.push({ kind: 'market', text: 'A bank in every residence. Dessau, Meiningen, Gera, Coburg and Luxembourg all license banks to print notes and found companies. A thousand people sleep on the stairs in Vienna for shares in the Creditanstalt. Prussia will not allow it, so Berlin invests in Dessau.' });
  }),
  at('de-hamburg', 1857, 11, (s, news) => {
    s.market *= 0.8;
    s.economy = Math.max(0.78, s.economy - 0.07);
    s.creditCrunch = Math.max(s.creditCrunch, 12);
    trend(s, 0.9, 0.88, 20);
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    news.push({ pop: 'panic', kind: 'event', text: 'Panic. The failures in New York have reached Hamburg, where a hundred and fifty houses stop in three weeks and nobody\'s bill is worth the paper. Only a train of silver from Vienna saves the city. Ruhr mines and the new banks fall by half, and there is no selling a railroad bond at any price.' });
  }),
  at('de-regency', 1858, 10, (s, news) => {
    s.market *= 1.03;
    news.push({ kind: 'politics', text: 'Frederick William has lost his mind and his brother William is regent of Prussia. He dismisses the old ministers and speaks of moral conquests in Germany. The papers call it a new era. Von der Heydt keeps his desk.' });
  }),
  at('de-italian-war', 1859, 5, (s, news) => {
    s.market *= 0.85;
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    trend(s, 0.96, 0.95, 8);
    news.push({ kind: 'event', text: 'France and Austria are fighting in Lombardy and Prussia has called up half its army. Nobody will buy a share while the trains are full of soldiers. The French got their men to the battlefield by railroad in days, and the Prussian General Staff sets up an office to study it.' });
  }),
  at('de-villafranca', 1859, 7, (s, news) => {
    s.market *= 1.1;
    trend(s, 1.02, 1.05, 18);
    news.push({ kind: 'event', text: 'The Emperors have made peace at Villafranca, over the heads of everybody. The Prussian reserves go home, and shares get back most of what they lost in May.' });
  }),
  at('de-commercial-code', 1861, 5, (_s, news) => {
    news.push({ kind: 'politics', text: 'The states adopt one code of commercial law from Holstein to the Alps. A bill, a partnership or a freight contract now means the same thing on both sides of a border. A joint-stock company still needs a government\'s leave.' });
  }),
  at('de-french-treaty', 1862, 3, (s, news) => {
    s.tariff = 'reduced';
    news.push({ kind: 'politics', text: 'Prussia signs a trade treaty with France. Iron, cloth and wine will come in at half the old duty, and the rest of the Customs Union may accept it or leave. Austria, which cannot, understands what it is being told.' });
  }),
  at('de-bismarck', 1862, 9, (s, news) => {
    s.market *= 0.96;
    news.push({ kind: 'politics', text: 'The chamber will not pay for the King\'s army, and the King has sent for Otto von Bismarck. He tells the budget committee that the great questions of the day are settled by iron and blood and not by speeches. The liberals give him until Christmas.' });
  }),
  at('de-polish-rising', 1863, 2, (s, news) => {
    s.market *= 0.97;
    news.push({ kind: 'event', text: 'The Poles have risen against the Tsar. Trains stop at the border, rails are torn up on the Warsaw line, and Prussia lets Russian soldiers chase rebels across its territory. Breslau\'s trade with the East is at a stand.' });
  }),
  at('de-danish-war', 1864, 2, (s, news) => {
    s.market *= 0.95;
    news.push({ kind: 'event', text: 'Prussian and Austrian troops cross the Eider in the snow to take Schleswig from the Danes. The trains through Hamburg carry field guns, and the ferries across the Elbe carry the trains.' });
  }),
  at('de-duppel', 1864, 4, (s, news) => {
    s.market *= 1.06;
    trend(s, 1.03, 1.05, 16);
    news.push({ kind: 'event', text: 'The Prussians storm the Danish redoubts at Düppel on the eighteenth, after two weeks of shells from Mr. Krupp\'s steel guns. The Exchange rises before the church bells have stopped, and the chamber finds it harder to hate Mr. von Bismarck.' });
  }),
  at('de-gastein', 1865, 8, (s, news) => {
    s.market *= 0.98;
    news.push({ kind: 'politics', text: 'At Gastein, Prussia and Austria divide what they took from Denmark, Schleswig to one and Holstein to the other. Bismarck calls it papering over the cracks. That summer he finds money for a war without the chamber, by selling the state\'s rights in the Cologne and Minden Railroad back to the company.' });
  }),
  at('de-loan-notes', 1866, 5, (s, news) => {
    s.market *= 0.78;
    s.creditCrunch = Math.max(s.creditCrunch, 5);
    trend(s, 0.93, 0.95, 4);
    news.push({ pop: 'panic', kind: 'market', text: 'A great bank in London has failed, and Prussia is calling up its reserves. The Berlin Exchange has not been so low since 1848, and the Bank of Prussia asks nine per cent. The government opens loan offices that lend on goods and shares in notes of their own printing. The chamber was not asked.' });
  }),
  at('de-koniggratz', 1866, 7, (s, news) => {
    s.market *= 1.22;
    s.creditCrunch = 0;
    trend(s, 1.05, 1.08, 14);
    news.push({ kind: 'event', text: 'Moltke brought three armies into Bohemia on five railroads, while the Austrians had one, and joined them on the battlefield of Königgrätz on the third. The war is over in seven weeks. Austria is out of Germany, and every share in Berlin is up.' });
  }),
  at('de-indemnity', 1866, 9, (s, news) => {
    s.market *= 1.03;
    news.push({ kind: 'politics', text: 'Bismarck asks the chamber to forgive him four years of spending without a budget, and it does, by three to one. The liberals split over it. Those who voted for him will call themselves National Liberals.' });
  }),
  at('de-reichstag', 1867, 2, (_s, news) => {
    news.push({ kind: 'politics', text: 'The states north of the Main elect a Reichstag, by the vote of every man of twenty-five, rich or poor. It sits in Berlin to write a constitution for a North German Confederation. The army, the navy, the posts, and in time of war the railroads, will be the Confederation\'s business.' });
  }),
  at('de-luxembourg', 1867, 4, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'event', text: 'The King of Holland has offered to sell Luxembourg to France, and Bismarck lets the papers know of it. For three weeks everybody expects a war. London patches up a peace, and Moltke goes back to his timetables.' });
  }),
  at('de-zollparlament', 1868, 4, (_s, news) => {
    news.push({ kind: 'politics', text: 'A Customs Parliament meets in Berlin, with deputies from Bavaria, Württemberg and Baden beside the northerners. They may talk of tobacco, petroleum and iron and of nothing else. Someone proposes German unity anyway, and is ruled out of order.' });
  }),
  at('de-strousberg', 1868, 9, (s, news) => {
    s.market *= 1.03;
    news.push({ kind: 'market', text: 'Dr. Strousberg has the concession for nine hundred kilometers of railroad in Romania, with two dukes and a count to sign for it. The seven and a half per cent bonds go like hot rolls to pensioners, porters and the ladies of the court.' });
  }),
  at('de-trade-code', 1869, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Confederation throws open every trade. A man may set up as a baker, a brewer or an engine builder where he pleases, without a guild or a license. Meters and kilograms are to be the lawful measure from 1872.' });
  }),
  at('de-deutsche-bank', 1870, 3, (_s, news) => {
    news.push({ kind: 'market', text: 'A Deutsche Bank opens in Berlin with five million thalers, to finance Germany\'s trade overseas, which now goes through London. The old bankers wonder what it will find to do.' });
  }),
  at('de-company-law', 1870, 6, (s, news) => {
    trend(s, 1.04, 1.06, 8);
    for (const st of ['Prussia', 'Saxony']) if (s.legislatures[st]) ((s.stateLaws ??= {})[st] ??= {}).incorporation = -1;
    news.push({ kind: 'politics', text: 'From the eleventh, a joint-stock company in the Confederation needs no concession. It need only be entered in a register. A railroad still has to have its line approved, but nobody will ask any more whether its founders are honest.' });
  }),
  at('de-ems', 1870, 7, (s, news) => {
    s.market *= 0.72;
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    trend(s, 0.93, 0.96, 3);
    news.push({ pop: 'panic', kind: 'event', text: 'Bismarck cuts down a telegram from the King at Ems until it reads like a slap in the face, and gives it to the papers. France declares war on the nineteenth. The army is called up on the night of the fifteenth, and Moltke is found reading a novel. Every train is written down already.' });
  }),
  at('de-sedan', 1870, 9, (s, news) => {
    s.market *= 1.25;
    s.creditCrunch = 0;
    trend(s, 1.04, 1.06, 9);
    news.push({ kind: 'event', text: 'The Emperor of the French is a prisoner at Sedan, with a hundred thousand men. Six railroads from the north and three from the south put nearly half a million on the frontier in eighteen days. The French are still looking for their baggage.' });
  }),
  at('de-empire', 1871, 1, (s, news) => {
    s.market *= 1.08;
    trend(s, 1.05, 1.07, 14);
    news.push({ kind: 'politics', text: 'On the eighteenth, in the mirror gallery at Versailles, the German princes proclaim William of Prussia their Emperor. The South has joined the North. There is a Germany, with one Reichstag, one army and forty million people, and fifty railroads that do not agree about anything.' });
  }),
  at('de-reichstag-1871', 1871, 3, (_s, news) => {
    news.push({ kind: 'politics', text: 'All Germany votes for the first Reichstag of the Empire. The National Liberals are the largest party. A new one, the Center, speaks for the Catholics, who find themselves a minority.' });
  }),
  at('de-french-gold', 1871, 6, (s, news) => {
    s.market *= 1.1;
    trend(s, 1.06, 1.09, 12);
    news.push({ kind: 'market', text: 'The first of the French gold arrives in Berlin by special train. The state pays off its loans, and the men who held them look for something else to buy. A new company is founded nearly every working day.' });
  }),
  at('de-gold-mark', 1871, 12, (_s, news) => {
    news.push({ kind: 'market', text: 'The Reichstag votes the Empire one coinage, in gold. Three marks will go to the thaler. Seven kinds of money, thirty-three banks of issue and the southern gulden are to be melted down or burned.' });
  }),
  at('de-new-measures', 1872, 1, (s, news) => {
    trend(s, 1.07, 1.13, 11);
    news.push({ kind: 'market', text: 'Meters, liters and kilograms are the law from New Year\'s Day. Nobody on the Exchange has looked up. Prussia founded nearly as many companies last year as in the twenty before it, and there are breweries, building societies and a pleasure garden to be had at a premium before they have an address.' });
  }),
  at('de-rents', 1872, 7, (s, news) => {
    s.economy = Math.min(1.15, s.economy + 0.02);
    news.push({ kind: 'event', text: 'Berlin has a hundred thousand more people than beds. Families put out at the July quarter day are living in huts on the Cottbus common, and building lots at Schöneberg change hands twice before lunch. Potato farmers there are millionaires.' });
  }),
  at('de-three-emperors', 1872, 9, (s, news) => {
    s.market *= 1.03;
    news.push({ kind: 'politics', text: 'Three emperors review the Guard at Tempelhof, William, Francis Joseph and Alexander. The Exchange decides that there will be peace for ever, and buys.' });
  }),
  at('de-cannon-line', 1872, 12, (_s, news) => {
    news.push({ kind: 'politics', text: 'The ministry lays a bill before the chamber for a state railroad from Berlin to Metz, straight across the map, past most of the towns. It will cost a hundred and twenty million thalers with some other lines, paid out of the French gold. The deputies call it the cannon line.' });
  }),
  at('de-lasker', 1873, 2, (s, news) => {
    s.market *= 0.95;
    trend(s, 1.05, 1.0, 3);
    news.push({ kind: 'politics', text: 'On the seventh Eduard Lasker speaks in the Prussian chamber for two hours and a half, and reads out who was given railroad concessions and who sold them on. Privy Councilor Wagener, Bismarck\'s right hand, had one. So had two princes. Itzenplitz, the minister of trade, says he did not know, which nobody doubts. The King appoints a commission.' });
  }),
  at('de-vienna-crash', 1873, 5, (s, news) => {
    s.market *= 0.84;
    s.creditCrunch = Math.max(s.creditCrunch, 2);
    trend(s, 1.0, 0.92, 5);
    news.push({ pop: 'panic', kind: 'market', text: 'Vienna has crashed. On Friday the ninth a hundred and twenty firms failed before the Exchange was shut by the police. A week before, the Emperor had opened a World\'s Fair there. Berlin says that Austrians never could manage money, and marks everything down.' });
  }),
  at('de-may-laws', 1873, 5, (_s, news) => {
    news.push({ kind: 'politics', text: 'Prussia\'s May Laws put the training and the naming of priests under the state. Bishops will go to prison sooner than obey. Itzenplitz is out of the ministry of trade, and Achenbach has his desk.' });
  }),
  at('de-reich-railway-office', 1873, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Reichstag votes the Empire a Railway Office, to see that the constitution is kept on every line in Germany. It may inspect, inquire and advise. It may not order. Bismarck means it to be the thin end of something.' });
  }),
  at('de-last-payment', 1873, 9, (_s, news) => {
    news.push({ kind: 'politics', text: 'France has paid the last of its five thousand million, a year and a half early, and the last German soldier goes home. There will be no more gold by special train.' });
  }),
  at('de-krach', 1873, 10, (s, news) => {
    s.market *= 0.74;
    s.economy = Math.max(0.72, s.economy - 0.06);
    s.creditCrunch = Math.max(s.creditCrunch, 15);
    trend(s, 0.87, 0.78, 63);
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    news.push({ pop: 'panic', kind: 'event', text: 'The Quistorp bank in Berlin stops payment, and brings down most of the companies it had founded. In New York Jay Cooke has failed too. Shares in building societies, breweries and railroads that were fought for in the spring cannot be given away. The papers have a new word for the last three years. They call it the founders\' swindle.' });
  }),
  at('de-wage-cuts', 1874, 3, (s, news) => {
    for (const c of Object.values(s.companies)) if (c.controller !== PLAYER && !c.crown) c.wages = 'cut';
    news.push({ kind: 'event', text: 'The furnaces are going out along the Ruhr. Pig iron that brought a hundred and twenty marks a ton at the height of the boom is offered at seventy, Krupp borrows thirty million marks to stay open, and the private railroads cut wages.' });
  }),
  at('de-surcharge', 1874, 6, (s, news) => {
    for (const c of Object.values(s.companies)) if (c.controller !== PLAYER) c.rateIndex = Math.round(c.rateIndex * 1.06 * 100) / 100;
    news.push({ kind: 'politics', text: 'The Federal Council lets the railroads add up to a fifth to their freight rates, because coal, iron and wages have grown so dear. The boards had asked for it for two years. They get it a year after everything began to grow cheap, and the mine owners are beside themselves. Coal at a pfennig pays a tenth more from July.' });
  }),
  at('de-railway-bill', 1875, 4, (s, news) => {
    s.market *= 0.95;
    news.push({ kind: 'politics', text: 'The second draft of an imperial railroad law goes back in the drawer like the first. The states will not give the Empire a say in their tariffs. In the same month a Berlin paper asks whether war is in sight, and for a fortnight it is.' });
  }),
  at('de-founders-count', 1875, 10, (_s, news) => {
    news.push({ kind: 'market', text: 'Of eight hundred and forty-three companies floated since 1870, a good hundred and fifty are bankrupt or being wound up, and most of the others are quoted at less than half. People remember now that Dr. Strousberg once fed the poor of Berlin through a hard winter.' });
  }),
  at('de-mark-only', 1876, 1, (s, news) => {
    s.creditCrunch = Math.max(0, s.creditCrunch - 6);
    news.push({ kind: 'market', text: 'From New Year\'s Day the mark is the only money in Germany, and the Bank of Prussia is the Reichsbank. Your books have been kept in it all along, by a clerk who saw it coming. Bavarians are finding out what their gulden were worth.' });
  }),
  at('de-reich-railways', 1876, 4, (s, news) => {
    for (const [id, c] of Object.entries(s.companies)) if (!c.crown && c.controller !== PLAYER && prussianShare(s, id) > 0.5) c.price = Math.round(c.price * 1.06 * 8) / 8;
    news.push({ kind: 'politics', text: 'Bismarck asks the Prussian chamber for leave to sell the state\'s railroads to the Empire. There are sixty-three railroad administrations and more than a thousand tariffs, and his papers say the toll castles on the Rhine were less trouble. The Exchange buys the private roads, in the hope that the Empire will too.' });
  }),
  at('de-reich-railways-law', 1876, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'The law is signed on the fourth. Prussia offers its railroads to the Empire. Bavaria, Saxony and Württemberg answer that they will give up their railroads when they give up their kings. Saxony is buying up its private lines as fast as it can, so as to have nothing for sale.' });
  }),
  at('de-iron-duties', 1877, 1, (_s, news) => {
    news.push({ kind: 'politics', text: 'The last duty on iron falls on New Year\'s Day, as the free traders were promised in the good years. English rails are landed at Stettin for less than the Ruhr can roll them. The iron masters have formed a league, and it has found some landowners to talk to.' });
  }),
  at('de-reform-tariff', 1877, 7, (_s, news) => {
    news.push({ kind: 'politics', text: 'The state and the private roads agree at last on one scheme of freight classes for the whole of Germany. It takes the place of a library. The rates in it are still every road\'s own.' });
  }),
  at('de-reich-railways-fail', 1877, 12, (s, news) => {
    for (const [id, c] of Object.entries(s.companies)) if (!c.crown && c.controller !== PLAYER && prussianShare(s, id) > 0.5) c.price = Math.round(c.price * 0.95 * 8) / 8;
    news.push({ kind: 'politics', text: 'Nothing has come of the imperial railroads. Maybach has left the Railway Office, tired of a desk with no levers on it. Bismarck tells his guests that if the Empire will not have the railroads, there is still Prussia.' });
  }),
  at('de-maybach', 1878, 3, (_s, news) => {
    news.push({ kind: 'politics', text: 'Albert Maybach is minister of trade in Prussia. He is a railroad man, he has run the Upper Silesian and the Eastern, and he does not believe in private railroads. A deputation of directors calls to wish him joy, and goes home to look at the price lists.' });
  }),
  at('de-assassins', 1878, 6, (s, news) => {
    s.market *= 0.96;
    news.push({ kind: 'event', text: 'The Emperor is shot at twice in three weeks as he drives along Unter den Linden, and the second time he is badly hurt. Neither man was much of a Socialist. Bismarck dissolves the Reichstag to elect one that will do something about Socialists.' });
  }),
  at('de-socialist-law', 1878, 10, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Reichstag forbids the Socialists their meetings, their newspapers and their unions. It is said that it will have a tariff before it next, on iron and on rye, and that the free traders have had their day.' });
  }),
  // The state buys (theSale.ts has the letters, the bills and the votes).
  at('de-rumors', 1879, 1, (s, news) => {
    for (const [id, c] of Object.entries(s.companies)) if (!c.crown && c.controller !== PLAYER && prussianShare(s, id) > 0.5) c.price = Math.round(c.price * 1.03 * 8) / 8;
    news.push({ kind: 'market', text: 'Two of Maybach\'s councilors have been seen at the head office of the Berlin-Stettin with a list of questions, and they stayed to luncheon. It is said that Bismarck will have for Prussia what the Empire would not take. If the state buys, it will have to pay by the dividend, and there are roads on the list that pay six per cent and stand at eighty.' });
  }),
  at('de-electric-train', 1879, 5, (_s, news) => {
    news.push({ kind: 'event', text: 'The cannon line is open from Berlin toward Metz, and hardly anybody is on it. At the trade exhibition in Moabit, Werner Siemens draws eighteen people round a garden behind a little engine with no fire in it. It takes its power from the rail. The queue for it, at twenty pfennigs, is longer than the one for beer.' });
  }),
  at('de-tariff', 1879, 7, (s, news) => {
    s.economy = Math.min(1.15, s.economy + 0.03);
    s.market *= 1.05;
    trend(s, 1.02, 1.04, 24);
    news.push({ kind: 'politics', text: 'The Reichstag votes the tariff on the twelfth, ten marks on a ton of iron and ten on a ton of rye. The iron masters and the squires have found each other. Three ministers of the old free-trading sort resign. The furnaces that went out in 1874 are being lit again.' });
  }),
  at('de-alliance', 1879, 10, (_s, news) => {
    news.push({ kind: 'politics', text: 'Germany and Austria are allies. The old Emperor held out for a month, because the Tsar is his nephew, and signed because Bismarck said he would resign. The terms are secret. The Exchange knows them by the evening.' });
  }),
  at('de-secession', 1880, 8, (_s, news) => {
    news.push({ kind: 'politics', text: 'Twenty-eight National Liberals leave their party. Bamberger, Forckenbeck and Rickert will not follow Bismarck into duties on bread and railroads run by privy councilors. They call themselves the Liberal Union.' });
  }),
  at('de-cathedral', 1880, 10, (_s, news) => {
    news.push({ kind: 'event', text: 'Cologne cathedral is finished, six hundred and thirty-two years after it was begun. The last stone is set in the south tower on the fifteenth before the Emperor and most of the princes of Germany. The archbishop is in exile, and the railroads run special trains for three days.' });
  }),
  at('de-lichterfelde', 1881, 5, (_s, news) => {
    news.push({ kind: 'event', text: 'Siemens opens the first electric street railroad in the world, a mile and a half from the Anhalt line\'s station at Lichterfelde to the cadet school. Horses that step on both rails at once get a shock, and their owners write to the papers.' });
  }),
  at('de-reichstag-1881', 1881, 10, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Empire has voted against Bismarck. The three liberal parties of the left come back with a hundred and fifteen seats between them, and the Center with a hundred. He tells the Reichstag he is tired of being shot at, and stays.' });
  }),
  at('de-message', 1881, 11, (_s, news) => {
    news.push({ kind: 'politics', text: 'Bismarck reads the Reichstag a message from the Emperor. The state is to insure working men against sickness, accident and old age. He wants the Socialists\' voters, and he does not mind saying so.' });
  }),
  at('de-bontoux', 1882, 1, (s, news) => {
    s.market *= 0.93;
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    trend(s, 0.98, 0.98, 14);
    news.push({ kind: 'market', text: 'The Union Générale has failed in Paris, the Catholics\' own bank, with its Austrian railroads and its Serbian ones. Lyons is ruined and Vienna is frightened. Berlin loses less than it might have, having been burned nine years ago.' });
  }),
  at('de-stadtbahn', 1882, 2, (_s, news) => {
    news.push({ kind: 'building', text: 'Berlin has a railroad through the middle of it. The state\'s City Line runs seven miles on seven hundred brick arches, from the Silesian Station to Charlottenburg, with four tracks and a view into everybody\'s first-floor windows. A company was to have built it, and had more shares than money.' });
  }),
  at('de-gotthard', 1882, 6, (s, news) => {
    for (const id of ['baden-state', 'bergisch-markisch', 'rhenish']) if (s.companies[id] && !s.companies[id]!.crown) s.companies[id]!.price = Math.round(s.companies[id]!.price * 1.03 * 8) / 8;
    news.push({ kind: 'building', text: 'Trains run under the Gotthard, nine miles through the Alps. Germany put in thirty million francs, and Ruhr coal can go to Milan by rail in two days. Nearly two hundred men were killed in the boring, and the engineer died in the tunnel seven months before the headings met.' });
  }),
  at('de-sickness', 1883, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Reichstag votes sickness insurance for working men, two thirds of it paid by the man and a third by his master. No country has such a thing. The railroads have had sick funds for thirty years, and say so.' });
  }),
  at('de-niederwald', 1883, 9, (_s, news) => {
    news.push({ kind: 'event', text: 'The Emperor unveils a Germania forty feet high on the Niederwald, looking across the Rhine toward France. Two anarchists have put dynamite in a drain under the road he drives along. It has rained, and the fuse is wet.' });
  }),
  at('de-freeminded', 1884, 3, (_s, news) => {
    news.push({ kind: 'politics', text: 'The Liberal Union and the Progress men join in one German Free-minded party, a hundred strong in the Reichstag. Everyone knows whom it is waiting for. The Crown Prince is fifty-two, and his wife is English.' });
  }),
  at('de-luderitz', 1884, 4, (s, news) => {
    trend(s, 0.96, 0.98, 30);
    news.push({ kind: 'politics', text: 'A tobacco merchant of Bremen has bought a stretch of African desert for some rifles and a hundred pounds, and Bismarck puts the flag over it. Germany has a colony. There is no water in it. At home iron is falling again, and nobody knows why.' });
  }),
  at('de-reichstag-1884', 1884, 10, (_s, news) => {
    news.push({ kind: 'politics', text: 'The new Free-minded party loses a third of its seats at its first election, and the Socialists, who may not hold a meeting, double theirs to twenty-four. Bismarck has the colonies to thank for the one and himself for the other.' });
  }),
  at('de-congo', 1884, 11, (_s, news) => {
    news.push({ kind: 'politics', text: 'Fourteen powers sit down in Bismarck\'s palace in the Wilhelmstrasse to agree who may have the Congo. There is a map of Africa on the wall sixteen feet high. No African has been asked.' });
  }),
  at('de-rye-duty', 1885, 5, (_s, news) => {
    news.push({ kind: 'politics', text: 'The duty on rye goes up from ten marks a ton to thirty. American and Russian grain is so cheap that the squires say they would be ruined at anything less. The east of Prussia goes on selling its rye to its own railroads\' other end.' });
  }),
  at('de-benz', 1886, 7, (_s, news) => {
    news.push({ kind: 'event', text: 'Herr Benz, who makes gas engines in Mannheim, drives round the Ringstrasse on three wheels with no horse. His son runs beside with a bottle of benzine in case it stops. A local paper thinks that it may have a future.' });
  }),
  at('de-war-scare', 1887, 1, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'politics', text: 'Bismarck wants an army voted for seven years, and has dissolved the Reichstag for offering him three. General Boulanger is minister of war in Paris, and reserves are being called up in Alsace. Every bond on the list is lower.' });
  }),
  at('de-reichstag-1887', 1887, 2, (s, news) => {
    s.market *= 1.04;
    trend(s, 1.05, 1.05, 36);
    news.push({ kind: 'politics', text: 'The voters have been told that the French are coming, and give Bismarck the Reichstag he wants. The Conservatives and the National Liberals stood down for each other in every seat. The Free-minded party is cut in half.' });
  }),
  at('de-canal', 1887, 6, (_s, news) => {
    news.push({ kind: 'building', text: 'The Emperor, who is ninety, lays the first stone of a canal at Holtenau, from Kiel to the mouth of the Elbe. The navy will go through it, and so will a good deal that now goes by rail.' });
  }),
  at('de-lombard', 1887, 11, (s, news) => {
    s.market *= 0.97;
    s.creditCrunch = Math.max(s.creditCrunch, 2);
    news.push({ kind: 'market', text: 'The Reichsbank will lend nothing on Russian bonds from the tenth. Half the savings of Germany are in them. They go to Paris by the cartload, and the Tsar, who was to dine with the Emperor next week, will do his borrowing there.' });
  }),
  at('de-william-dies', 1888, 3, (_s, news) => {
    news.push({ kind: 'event', text: 'The Emperor William is dead on the ninth, a few days short of ninety-one. He fought Napoleon. His son is brought from San Remo in a closed train, through a snowstorm, with a silver tube in his throat, and is the Emperor Frederick.' });
  }),
  at('de-frederick-dies', 1888, 6, (_s, news) => {
    news.push({ kind: 'event', text: 'The Emperor Frederick dies after ninety-nine days. The liberals had waited for him for twenty years. His son William is twenty-nine, likes uniforms, locomotives and his own voice, and is said to admire the Chancellor.' });
  }),
  at('de-frankfurt-station', 1888, 8, (_s, news) => {
    news.push({ kind: 'building', text: 'Frankfurt opens the largest railroad station in Europe, eighteen tracks under three iron arches, in place of three stations side by side. On the first evening an engine comes in too fast and stops in the concourse.' });
  }),
  at('de-anatolia', 1888, 10, (_s, news) => {
    news.push({ kind: 'building', text: 'The Sultan gives the Deutsche Bank a concession for a railroad across Anatolia to Angora. Its director says that German money has run out of railroads to build at home, and will have to learn Turkish. There is a map in his office on which the line goes on to Baghdad.' });
  }),
  at('de-miners', 1889, 5, (s, news) => {
    s.economy = Math.max(0.72, s.economy - 0.03);
    news.push({ kind: 'event', text: 'Ninety thousand miners are out on the Ruhr, for an eight-hour shift and fifteen per cent. Troops have fired on them. Three of them are received by the young Emperor in their Sunday coats, and the owners are told to be reasonable. The coal trains stand empty for three weeks.' });
  }),
  at('de-old-age', 1889, 6, (_s, news) => {
    news.push({ kind: 'politics', text: 'Working men are to have a pension at seventy, by twenty votes in the Reichstag. Few of them live so long. It is the last of the three insurances the old Emperor promised, and Bismarck looks as if he would like one himself.' });
  }),
];
