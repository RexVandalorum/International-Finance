import { GERMANY } from './era';
import type { RailGameState, RailNews } from './railGame';

// The history of Germany before there was one, from the ban on dealing in
// railroad receipts to the war for Schleswig. The hungry years, the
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
  at('de-railroad-tax', 1853, 5, (_s, news) => {
    news.push({ kind: 'politics', text: 'Prussia taxes the profits of its private railroads. Von der Heydt tells the chamber what the money is for. It is to buy up railroad shares, a few every year, until the state owns them all.' });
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
];
