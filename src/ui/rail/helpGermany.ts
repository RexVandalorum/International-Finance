import type { HelpEntry, HelpTopic } from './help';

// The notes behind the question marks in a game of the German states: what
// the thing was in Germany before the Reich. Where the game works differently
// here, the note on the game is replaced as well.

export const GERMAN_HELP: Partial<Record<HelpTopic, Partial<HelpEntry>>> = {
  shares: { history: 'A subscriber signed for his shares, paid a tenth, and got a receipt he could sell the same afternoon. In the spring of 1844 the receipts of railroads that had not chosen a route changed hands on the steps of the Berlin Exchange, until the King forbade it in May.' },
  margin: { history: 'Berlin dealt for the end of the month and carried a bargain over for a fee. When the installments fell due in 1845 and 1846, men who had bought with borrowed money sold together, and the best Prussian shares lost a fifth.' },
  notoriety: { history: 'The press was censored until 1848, so a scandal traveled by letter and in the coffee-houses. When the censors went home the newspapers made up for lost time.' },
  gazette: { history: 'The Railway Journal, printed at Brunswick and then Stuttgart from 1835, carried the reports of every line in Germany. For prices and politics men read the Cologne Gazette, the Augsburg Allgemeine and, in Berlin, the paper everybody called Aunt Voss.' },
  bonds: { history: 'A German railroad borrowed on priority bonds, which came before the shares and paid four or four and a half percent. A state might guarantee the interest on the shares themselves, and then wanted a say in the running of the road.' },
  newTrack: { history: 'Money was short and labor cheap, so the plains of the north were crossed on the level with light rails and few works. The hills were another matter. The Geislingen incline, the Göltzsch viaduct of twenty-six million bricks and the bridge at Dirschau were wonders of their day.' },
  construction: { history: 'Whole villages of Silesians, Hessians and Poles went on the tramp to the railroad works. In 1846 some hundred and eighty thousand were digging in Germany. They struck over truck shops and late pay, and frightened the governments more than the public.' },
  improve: { history: 'Most roads bought land and built bridges for two tracks and laid one. German mills rolled their first rails in the forties, and by 1860 had driven the English and the Belgians out of the country.' },
  gauge: { history: 'Nearly all Germany took George Stephenson\'s gauge with his engines. Baden alone laid five feet three, found itself cut off from every neighbor, and moved the whole of its lines in 1854 and 1855.' },
  works: { history: 'The Rhenish Railway built the harbor at Cologne and the Cologne and Minden the coal quays at Ruhrort. The great shops at Witten, Esslingen and Karlsruhe taught Germany to build engines.' },
  infrastructure: { history: 'The princes wanted a station fit to arrive at. Munich, Leipzig, Hanover and Karlsruhe built halls with round arches and towers, and a separate waiting room for the reigning house.' },
  charter: {
    title: 'A new railroad',
    game: 'Found a company of your own, sell its shares and bonds, and build from nothing. Every government whose country the line enters must grant a concession, and each looks after its own. A government that runs a state railroad seldom lets a private line compete with it. Your notoriety and your lobbyist\'s work help decide the rest.',
    history: 'The Prussian railroad law of 1838 asked a company to raise its capital, build within a term, carry the mails and one day let the state buy it. A line from Hamburg to Berlin needed five governments, and the Danish King, who was one of them, sent it the long way round.',
  },
  shell: { history: 'German companies let the earthwork by the mile to small masters and kept their own engineers, so there was less to steal. Bethel Henry Strousberg brought in the other way in the sixties. One contractor built the whole line, took his pay in shares, and sold them for what he could get. Eduard Lasker read some of the contracts aloud in the Prussian chamber in February 1873.' },
  press: { history: 'Every state licensed its newspapers and could close one overnight. A minister did not need to buy an editor when he could dine him. After 1862 Bismarck did both.' },
  merger: { history: 'The Prussian state took the Bergisch and Märkisch and the Upper Silesian under its management in the fifties, leaving the shareholders their dividend and nothing to say. Private roads merged seldom, since each needed the King\'s leave.' },
  ownership: { history: 'The founders of the Rhenish and the Cologne and Minden were a few dozen merchants and bankers who sat on one another\'s boards. The Prussian state held a seventh of the Cologne and Minden from the first day.' },
  annualMeeting: { history: 'German companies capped the votes one man could cast, so a rich holder registered his shares in the names of his clerks and cousins and marched them in together.' },
  labor: { history: 'Railroad men wore a uniform, swore an oath and stood to attention, and on the state lines a careful man could hope for a pension. Most were old soldiers. Unions were forbidden, and strikes with them, until the end of the sixties.' },
  officers: { history: 'The first engineers learned their trade in England or on the Berlin and Potsdam. Karl Etzel built the Württemberg lines and Franz Reuleaux wrote the books. On the state roads a privy counselor sat over every one of them.' },
  board: { history: 'A board of management ran the road and a committee of the shareholders watched it. In Prussia a royal commissioner watched both.' },
  loans: { history: 'A merchant borrowed on bills with two good names. A squire borrowed on his estate from the land bank of his province, at three and a half percent, and never paid it back.' },
  running: { history: 'The fourth class, with no seats and room for a goose, began on the Cologne and Minden and filled the trains. Coal rode from the Ruhr to Berlin from 1860 at one pfennig a hundredweight a mile, and drove the English coal out of the city.' },
  shortSelling: { history: 'Prussia made a law against selling Spanish bonds for future delivery in 1836 and against railroad receipts in 1844. Both could be got round by not asking a court to enforce the bargain.' },
  expenses: { history: 'German roads burned coke, and then coal from the fifties. Wages were low and engines dear, so a road kept its engines a long time and its men longer.' },
  capital: { history: 'A share had to be paid in full before it could be traded, after 1844. The state liked a round capital that matched the engineer\'s estimate, and was slow to allow more when the estimate proved wrong.' },
  pools: { history: 'The Union of German Railroad Administrations, begun by ten Prussian roads in 1846, agreed on couplings, tickets and the division of through receipts across thirty governments. The North German Union of 1848 and others after it shared the traffic itself.' },
  lobbyist: {
    game: 'A man who knows the ministries. Spend on him each month and point him at the governments you need, and he opens doors for your concessions, shuts them on your rivals\', and speaks up in the committees of the Customs Union, and later of the Reichstag.',
    history: 'Nobody in a German ministry took a bribe, and nearly everybody took advice from a friend. A seat on a board after retirement was thought quite proper.',
  },
  debates: {
    title: 'Before the governments',
    game: 'Measures before the Customs Union, and from 1866 the Reichstag, that touch the railroads, bills before the Prussian chamber, and concessions before each government. Click a measure to work it. Give evidence, take up the newspapers, give dinners, or set your men on it. A concession is worked from its own row.',
    history: 'The Customs Union met once a year in a different capital, and any one of its members could stop anything. It lowered the duty on iron, raised it, and lowered it again, and never once discussed a railroad.',
  },
  monopolies: {
    title: 'Monopolies and cartels',
    game: 'The game counts how much of the freight of a German state one man\'s railroads carry, or one pool. One of them alone has combined with nobody, and what the state runs is nobody\'s monopoly. Past half the talk begins, and at 60% people call it a monopoly, sooner where the rates are high and later where they are low. The landowners and the merchants lean against the railroads, and the place grows angrier with you if the hold is yours. No law forbids it, and no court will break it up. You can ask competing railroads into a pool, once a year for each. With 30% of a trade in at least three works you can form a cartel, which raises the price for everyone in the trade by up to a fifth. Members drift away from it, sooner in a bad market. The coal of the Ruhr and the steel mills have syndicates of their own.',
    history: 'In 1897 the Imperial Court at Leipzig held that a cartel was a contract like any other, and that a member who broke it could be made to pay.',
  },
  bosses: {
    title: 'Friends at court',
    game: 'Men with an uncle in every ministry. Retained, one warms a government toward the railroads and pushes your business along. A fickle man may sell himself to a richer rival, and a careless one may talk.',
  },
  legislatures: {
    title: 'The governments',
    game: 'A map of the German states, with the Customs Union, and later the Reichstag, in a tile out at sea, colored by the overlay you pick. Left-click one for its special projects and prices and whether your lobbyist works there. Right-click for its page. Only Prussia has a chamber that takes up bills on railroads, from 1849, and from the autumn of 1854 a house of lords may throw out what it passes. In October 1866 Prussia takes Hanover, Electoral Hesse, Nassau, Frankfurt and Holstein, and what you had bought there is worth nothing.',
    history: 'In 1844 there were thirty-nine governments between the Alps and the Baltic, from the Emperor of Austria to the Prince of Schaumburg-Lippe. A railroad from Berlin to Frankfurt crossed nine of them. Some wanted the line in order to have it, and some in order that a neighbor should not.',
  },
  congress: {
    title: 'The Customs Union and the Reichstag',
    game: 'The Customs Union is the one body in which the German governments decide anything together. It sets the duties on iron and the rules of trade that bind every road in it. From the end of 1866 that work passes to a Reichstag, elected by every man of twenty-five, with parties of its own.',
    history: 'Prussia drew the other states into one tariff between 1828 and 1834. Hanover and Oldenburg joined in 1854, the Hanse towns not for another thirty years. Austria was never asked.',
  },
  law: { history: 'The Rhineland kept the French code, with juries and open courts, and the rest of Prussia tried a man on paper behind closed doors until 1849. Debtors went to prison everywhere. Those who could reach Bremen went to America.' },
  fortune: { history: 'Few men in Germany owned a million thalers in 1844 who were not princes. By 1865 Krupp, Borsig\'s son, the Oppenheims and a dozen others did, and most of it had come from railroads.' },
  backgrounds: { history: 'German railroads were built by wool merchants from Aachen, sugar boilers from Magdeburg, booksellers from Leipzig and bankers from Cologne. The squires came late, and usually to sell land.' },
  exchange: {
    game: 'What your own money can buy besides railroad shares, such as the debts of the German governments, the lottery loans, Austrian and Russian paper, the shares of the banks and ironworks as they are founded, and grain, spirit, wool and coal. Prices move with the harvest, the money market and the news.',
    history: 'Frankfurt dealt in governments and Berlin in railroads and rye. Austrian Metalliques were the great gamble of the age, and half the burghers of Frankfurt held them when Vienna rose in 1848.',
  },
  broker: { history: 'Only a sworn broker could set the official price at Berlin. Everybody else dealt outside the door, or at Kranzler\'s.' },
  orders: { history: 'A customer in the provinces sent his limit by post and learned a week later what had been done. The state telegraph opened to the public in 1849, at a price that made men brief.' },
  goods: { history: 'Germany sold rye and wheat to England until the empire had grown too many mouths of its own. Bismarck put a duty on foreign grain in 1879 and raised it in 1885 and 1887, to please the landowners of the East. From 1893 the collieries of the Ruhr sold nearly all their coal through one syndicate at one price.' },
  regionWages: { history: 'Farm hands left East Prussia and Posen for the pits of the Ruhr by the hundred thousand, and the landowners brought in Poles from across the Russian border to cut the rye.' },
  conditions: { history: 'The potato failed in 1845 and the rye in 1846, and the hunger of 1847 closed the shops before the revolution closed the Exchange. The fifties were a boom such as nobody living had seen, and Hamburg ended it in 1857. The founders\' boom of 1871 was greater still. It broke in the autumn of 1873, and prices went on falling for six years.' },
  barons: { history: 'The Rhineland built Germany\'s first private railroads, and Camphausen, Hansemann, Mevissen and the Oppenheims quarreled over every mile. In 1848 two of them governed Prussia.' },
  ship: { history: 'From 1847 a wagon could run from Cologne to Königsberg over any road in the Union. The clearing house in Berlin worked out what each was owed, to the pfennig.' },
  family: { history: 'A merchant\'s son married a merchant\'s daughter, and the business grew by it. A banker\'s daughter with a large dowry might marry a lieutenant with a small estate.' },
  home: {
    game: 'The town you live in. The government of its state is a little kinder to a man of property who lives there.',
    history: 'Mevissen kept his house in the Zeughausstrasse in Cologne, Borsig built a villa with a palm house beside his works at Moabit, and Krupp lived among his chimneys until the smoke turned his wife\'s flowers black.',
  },
  spending: { history: 'Cologne\'s merchants paid to finish the cathedral, begun in 1248 and stopped in 1560. It took them until 1880. A title cost less, if a man knew which duke to ask.' },
};
