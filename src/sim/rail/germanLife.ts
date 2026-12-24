import type { Item, ItemId, Match } from './personal';
import type { Entry } from './social';
import type { Charity, Trip, Variant, VariantKind } from './spendingCatalog';

// How a rich man lived in the Germany of the forties and fifties: a house in
// Berlin or on the Rhine, a Junker's bankrupt estate, the waters at
// Baden-Baden, and a decoration from the King for the buttonhole. The prices
// are in thalers, and the game shows them in marks at three to the thaler.

export const GERMAN_ITEMS: Record<ItemId, Item> = {
  rooms: { label: 'Rooms at the Hôtel de Russie', blurb: 'A suite with a parlor by the Palace Bridge, the hotel\'s table and its servants. Respectable, and nobody calls on you there.', cost: 0, upkeep: 150, standing: 0, resale: 0 },
  townhouse: { label: 'A House on a Good Street', blurb: 'The first floor for the family, the ground floor for the office, a cook, a maid and a coachman. A man of business lives so.', cost: 30_000, upkeep: 350, standing: 8, resale: 0.7 },
  mansion: { label: 'A Palais', blurb: 'Columns, a carriage court and a ballroom for two hundred, beside the ministers and the princes.', cost: 180_000, upkeep: 1_300, standing: 20, resale: 0.6 },
  newport: { label: 'A Country Estate', blurb: 'A manor house, rye fields and a seat in the district assembly. Society goes to the country in August, and a gentleman has land.', cost: 150_000, upkeep: 800, standing: 18, resale: 0.7 },
  yacht: { label: 'A Yacht', blurb: 'A schooner on the Alster and the Elbe, among the Hamburg merchants who race them.', cost: 40_000, upkeep: 500, standing: 8, resale: 0.5 },
  railcar: { label: 'A Private Saloon Carriage', blurb: 'Your own carriage, coupled to any express that runs over standard gauge. You arrive everywhere rested.', cost: 10_000, upkeep: 130, standing: 5, resale: 0.5 },
  art: { label: 'Old Masters', blurb: 'Paintings bought in Dresden, Antwerp and Paris. They hold their value.', cost: 50_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A Box at the Opera', blurb: 'Where the old families can see you, and you them.', cost: 8_000, upkeep: 200, standing: 6, resale: 0 },
  trotters: { label: 'A Stable of Horses', blurb: 'East Prussian horses, and a place in the field at the Berlin races behind the officers of the Guard.', cost: 25_000, upkeep: 350, standing: 7, resale: 0.5 },
  church: { label: 'Build a Church', blurb: 'A brick church with your name on the foundation stone. The pious forgive a great deal.', cost: 45_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a College', blurb: 'A school or a university foundation that bears your name for ever.', cost: 450_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
};

export const GERMAN_MATCHES: Record<Match, { label: string; blurb: string }> = {
  heiress: { label: 'An heiress', blurb: 'Her father, a silk manufacturer in Krefeld, settles a fortune on the marriage.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s house places your roads\' priority bonds a quarter-point cheaper.' },
  political: { label: "A count's daughter", blurb: 'Her father\'s friends at court and in the ministries look kindly on your concessions.' },
  love: { label: 'A love match', blurb: 'No money and no connections, but a happy home, a steadier name, and notoriety fades faster.' },
};

export const GERMAN_NAMES = {
  brides: ['Mathilde von Rosen', 'Adelheid Merkens', 'Charlotte Andreae', 'Ottilie von Bredow', 'Henriette Schramm', 'Klara Herstatt', 'Sophie von Arnstedt', 'Emilie Brockhoff'],
  sons: ['Friedrich', 'Wilhelm', 'Karl', 'Heinrich', 'Ludwig', 'Otto', 'August', 'Ernst'],
  daughters: ['Luise', 'Charlotte', 'Elisabeth', 'Marie', 'Sophie', 'Auguste', 'Klara', 'Amalie'],
};

export const GERMAN_VARIANTS: Record<VariantKind, Variant[]> = {
  newport: [
    { id: 'wannsee', name: 'A Villa on the Havel', blurb: 'A white villa among the pines by the water, half an hour from Berlin by the Potsdam line.', cost: 25_000, upkeep: 200, standing: 6, resale: 0.7 },
    { id: 'baden', name: 'A Villa at Baden-Baden', blurb: 'By the pump room and the casino, where half of Europe spends July and loses its money.', cost: 60_000, upkeep: 450, standing: 10, resale: 0.7 },
    { id: 'rhine', name: 'A Castle on the Rhine', blurb: 'A ruin with a view, rebuilt with towers and gaslight, as the King has done at Stolzenfels.', cost: 120_000, upkeep: 700, standing: 14, resale: 0.5 },
    { id: 'newport', name: 'A Manor in Pomerania', blurb: 'Eight thousand acres of rye and pine that its last Junker could not keep. A gentleman has land.', cost: 150_000, upkeep: 600, standing: 18, resale: 0.7 },
  ],
  yacht: [
    { id: 'launch', name: 'A Sailing Boat on the Alster', blurb: 'Trim and quick, for the Sunday races under the windows of the Jungfernstieg.', cost: 4_000, upkeep: 50, standing: 3, resale: 0.5 },
    { id: 'coastal', name: 'A Schooner on the Elbe', blurb: 'A hundred tons and a crew of eight, for Heligoland in July.', cost: 30_000, upkeep: 400, standing: 8, resale: 0.5 },
    { id: 'ocean', name: 'A Steam Yacht on the Rhine', blurb: 'Paddle wheels, an awning and a cook, to carry ministers past the castles in comfort.', cost: 90_000, upkeep: 900, standing: 14, resale: 0.5 },
  ],
  railcar: [
    { id: 'business', name: 'A Directors\' Carriage', blurb: 'The company\'s inspection carriage, at your call.', cost: 5_000, upkeep: 70, standing: 3, resale: 0.5 },
    { id: 'palace', name: 'A Saloon Carriage', blurb: 'Plush, walnut and a stove. You arrive everywhere rested.', cost: 10_000, upkeep: 130, standing: 5, resale: 0.5 },
    { id: 'hotel', name: 'A Court Carriage', blurb: 'Built by Pflug of Berlin on the pattern of the King\'s, with a sitting room, beds and a pantry.', cost: 30_000, upkeep: 350, standing: 9, resale: 0.5 },
  ],
  opera: [
    { id: 'konigstadt', name: 'The Königstadt Theater', blurb: 'Farces and comic opera by the Alexanderplatz, where the citizens laugh at the ministers.', cost: 2_500, upkeep: 60, standing: 2, resale: 0, to: 1851 },
    { id: 'gewandhaus', name: 'The Gewandhaus, Leipzig', blurb: 'A subscription to Mendelssohn\'s concerts, the finest orchestra in Europe.', cost: 4_000, upkeep: 100, standing: 4, resale: 0 },
    { id: 'dresden', name: 'The Court Theater, Dresden', blurb: 'Semper\'s new house, where a conductor called Wagner puts on operas of his own.', cost: 6_000, upkeep: 150, standing: 5, resale: 0, to: 1869 },
    { id: 'academy', name: 'The Royal Opera, Berlin', blurb: 'On Unter den Linden across from the Palace, rebuilt since the fire. The King is two boxes away.', cost: 8_000, upkeep: 200, standing: 6, resale: 0 },
  ],
  trotters: [
    { id: 'saddle', name: 'A Hack for the Tiergarten', blurb: 'A handsome horse to ride under the lindens before breakfast.', cost: 900, upkeep: 14, standing: 1, resale: 0.5 },
    { id: 'pair', name: 'A Pair of Carriage Horses', blurb: 'Matched blacks from Trakehnen and a landau with your initials on the door.', cost: 8_000, upkeep: 120, standing: 4, resale: 0.5 },
    { id: 'stable', name: 'A Racing Stable', blurb: 'A string at the Tempelhof course. Counts will talk to a man about horses who will talk to him of nothing else.', cost: 25_000, upkeep: 350, standing: 7, resale: 0.5 },
  ],
  church: [
    { id: 'parsonage', name: 'A Parsonage', blurb: 'A house for a poor pastor. He remembers you in his prayers.', cost: 4_500, upkeep: 0, standing: 1, resale: 0, absolves: 1 },
    { id: 'chapel', name: 'A Village Church', blurb: 'Whitewash and a slate steeple, for a village your line has made into a town.', cost: 14_000, upkeep: 0, standing: 2, resale: 0, absolves: 3 },
    { id: 'brownstone', name: 'A Brick Church in Berlin', blurb: 'In the round-arched style the King likes, with your name on the foundation stone. The pious forgive a great deal.', cost: 45_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
    { id: 'cathedral', name: 'A Tower for Cologne Cathedral', blurb: 'The crane has stood on the stump of the south tower for three hundred years. The King, the Archbishop and the Protestants all want it finished.', cost: 450_000, upkeep: 0, standing: 16, resale: 0, absolves: 14 },
  ],
  university: [
    { id: 'womens', name: 'A School for Young Women', blurb: 'A training school for teachers. The reformers think better of you.', cost: 90_000, upkeep: 0, standing: 7, resale: 0, absolves: 5 },
    { id: 'institute', name: 'A Trade School', blurb: 'Engineers and chemists for the railroads and the works, as Beuth trains them in Berlin.', cost: 180_000, upkeep: 0, standing: 12, resale: 0, absolves: 9 },
    { id: 'university', name: 'A University Foundation', blurb: 'Lecture halls, a library and professors\' chairs that bear your name for ever.', cost: 450_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
  ],
};

export const GERMAN_CHARITIES: Charity[] = [
  { id: 'alms', name: 'Bread for the Poor', blurb: 'Bread and firewood for the poor of the parish at Christmas.', cost: 2_200, standing: 1, absolves: 0 },
  { id: 'hospital', name: 'A Hospital Ward', blurb: 'A ward with the deaconesses, and your name over the door.', cost: 22_000, standing: 3, absolves: 4 },
  { id: 'asylum', name: 'An Orphanage', blurb: 'A home for the children of men killed on the railroads.', cost: 110_000, standing: 6, absolves: 10 },
];

export const GERMAN_TRIPS: Trip[] = [
  { id: 'saratoga', name: 'A Season at Baden-Baden', blurb: 'The pump room in the morning, the casino at night, and three finance ministers on the promenade.', cost: 2_200, standing: 2 },
  { id: 'europe', name: 'A Winter in Italy', blurb: 'Rome and Naples with a guidebook by Baedeker and an introduction to every dealer who has an altarpiece to sell.', cost: 9_000, standing: 4, artDiscount: 0.15 },
  { id: 'nile', name: 'A Voyage up the Nile', blurb: 'Professor Lepsius has numbered the pyramids for the King. You may see them before the crowd does.', cost: 18_000, standing: 6 },
];

/** What each of the great railroad men is like of an evening. `$` is his name as his friends say it. */
export const GERMAN_WITH: Record<string, { call: string; entries: Entry[] }> = {
  hansemann: { call: 'David Hansemann', entries: [
    { text: 'Dined with $ at Aachen. He proved between the soup and the fish that Prussia cannot build a railroad without a parliament.' },
    { text: 'Walked the ramparts with $, who has read every budget the King has published and believes none of them.', standing: 0.2 },
  ] },
  mevissen: { call: 'Gustav Mevissen', entries: [
    { text: 'Spent an evening in $\'s library at Cologne. He owns more philosophy than the university, and quoted Hegel on share capital.', standing: 0.3 },
    { text: 'Took a boat to the Drachenfels with $. He pointed out four companies he had founded before the castle came in sight.' },
  ] },
  harkort: { call: 'Friedrich Harkort', entries: [
    { text: 'Sat with $ in the old castle at Wetter, among the lathes. He was asking for railroads when the rest of you were asking what they were.' },
    { text: 'Heard $ speak at Hagen on steam, schools and the duty of ministers to get out of the way.', standing: 0.2 },
  ] },
  borsig: { call: 'August Borsig', entries: [
    { text: 'Was shown over the works at the Oranienburg gate by $, who stops to put a file right in a man\'s hand and never loses the thread.' },
    { text: 'Walked through $\'s hothouses at Moabit. The palms are warmed by the steam from the rolling mill.', standing: 0.3 },
  ] },
  krupp: { call: 'Alfred Krupp', entries: [
    { text: 'Stayed the night with $ at Essen, in the house in the middle of the works. The hammer shook the wine in the glasses, and he smiled at it.' },
    { text: 'Received eleven pages from $ in pencil about the correct way to order an axle.' },
  ] },
  bleichroder: { call: 'Gerson Bleichröder', entries: [
    { text: 'Took coffee with $ behind the Exchange. He had a letter from Paris an hour old, and mentioned the weather there.' },
    { text: 'Dined at $\'s table with two generals and an ambassador. Nobody spoke of money, which is how one knew it was about money.', standing: 0.4 },
  ] },
  strousberg: { call: 'Dr. Strousberg', entries: [
    { text: 'Dined with $ in the Wilhelmstrasse, off gold plate that he told you the price of.', standing: 0.2 },
    { text: 'Drove out with $, who bought a newspaper, a brewery and a pair of grays before luncheon.' },
  ] },
  adolph: { call: 'Adolph Hansemann', entries: [
    { text: 'Spent an hour with $ at the Discount Company. He said eleven words, and nine of them were numbers.' },
  ] },
  kirdorf: { call: 'Emil Kirdorf', entries: [
    { text: 'Went down a pit at Gelsenkirchen with $. He counted the men aloud, and the lamps, and found one lamp too many.' },
    { text: 'Dined with $ and nine other mine owners. They agreed on the price of coal before the soup, and on nothing afterward.', standing: 0.2 },
  ] },
  thyssen: { call: 'August Thyssen', entries: [
    { text: 'Met $ in a third-class carriage at Duisburg, eating sausage from a tin. He said that he was saving to buy the line.' },
    { text: 'Walked round the works at Bruckhausen with $, who asked you what was new and did not wait to be told.' },
  ] },
  siemens: { call: 'Georg von Siemens', entries: [
    { text: 'Called on $ at the Deutsche Bank. He could not find his hat, your letter or the contract, and knew all the figures by heart.' },
    { text: 'Heard $ on Anatolia for two hours after dinner. By the cigars you were halfway to Basra.', standing: 0.3 },
  ] },
  gwinner: { call: 'Arthur von Gwinner', entries: [
    { text: 'Was shown $\'s minerals, eleven cabinets of them, each with a label in his own hand and the price he had paid.', standing: 0.2 },
    { text: 'Took luncheon with $, who had a telegram from Constantinople under his napkin and said that it was from his tailor.' },
  ] },
  stinnes: { call: 'Hugo Stinnes', entries: [
    { text: 'Sat next to $ on the Rhine steamer. He was taken for a commercial traveler twice, and seemed pleased.' },
    { text: 'Was offered a coal mine by $ between two stations, and a half share in a steamer by the third.' },
  ] },
  furstenberg: { call: 'Carl Fürstenberg', entries: [
    { text: 'Traveled to Hamburg with $. A man asked him for the upper berth in his sleeping car, and he said that he would sleep on it.', standing: 0.3 },
    { text: 'Heard three new things from $ at the Exchange. By noon everybody was saying them, and two people were saying them about you.', standing: 0.2 },
  ] },
};

export const GERMAN_ALONE: Entry[] = [
  { text: 'Dined at Jagor\'s on Unter den Linden with three bankers. The pheasant was excellent and the gossip was better.', cash: -40, standing: 0.2 },
  { text: 'Lost two hundred gold pieces at roulette in Homburg and told no one.', cash: -400 },
  { text: 'Won a round sum on a mare at the Tempelhof races.', cash: 300 },
  { text: 'Took the waters at Carlsbad, where the whole of the Berlin Exchange walks up and down with a glass in its hand.', months: [7, 8], cash: -250, standing: 0.4 },
  { text: 'Spent a fortnight at Norderney. Sea bathing in the morning, and the King of Hanover\'s band all afternoon.', months: [7, 8], cash: -120 },
  { text: 'Went skating on the Rousseau Island in the Tiergarten. The whole town was out, and two lieutenants went through the ice.', months: [12, 1, 2] },
  { text: 'Left cards at forty doors on New Year\'s morning and drank punch at half of them.', months: [1], standing: 0.3 },
  { text: 'Sat for a daguerreotype. You were told not to breathe, and have come out honest.', cash: -10, standing: 0.1 },
  { text: 'Heard the sermon at the Matthäuskirche with half the ministry. It was against covetousness.', standing: 0.2 },
  { text: 'Heard Fräulein Lind sing Norma. The students took the horses out of her carriage and pulled it home.', months: [10, 11, 12, 1, 2], cash: -10, standing: 0.2 },
  { text: 'Read what the Kladderadatsch had to say of you over breakfast and laughed, eventually.' },
  { text: 'Spent the evening in Stehely\'s reading room among the newspapers and the men who are forbidden to write in them.' },
  { text: 'Spent a week in bed with a chill. The doctor prescribed seltzer and no telegrams.' },
  { text: 'Went up the Brocken with a guide and a stick, and saw your own line on the plain like a scratch on a table.', months: [5, 6, 7, 8, 9] },
  { text: 'Stood godfather to a partner\'s son and gave the child ten shares, which is how these things are done.', cash: -500, standing: 0.3 },
  { text: 'Watched the carnival procession at Cologne. One of the floats was a railroad director asleep on a sack of receipts.', months: [2] },
  { text: 'Went to the wool fair at Breslau, where the Silesian landowners sell their fleece and spend the money the same night.', months: [6], cash: -80 },
  { text: 'Went over the stalls at the Leipzig fair and was offered furs, books, and a concession for a line to Eger.', months: [4, 5, 10] },
  { text: 'Sat over the Rhenish with the men at your table until two, settled the German question, and walked home.', cash: -8 },
  { text: 'Christmas Eve. The tree was lit with real candles and one curtain.', months: [12], married: true },
  { text: 'Took a schooner to Heligoland with a party from the Senate and was the only one who dined.', needs: 'yacht', months: [6, 7, 8], standing: 0.4 },
  { text: 'Took the private carriage to Cologne with a cook and two directors, and did a month\'s business between the frontier posts.', needs: 'railcar' },
  { text: 'Gave a ball for three hundred. Two princes came, and one of them has written to ask for a loan.', needs: 'mansion', months: [12, 1, 2], cash: -1500, standing: 0.8 },
  { text: 'Heard Der Freischütz from your own box and was seen there, which is the point of a box.', needs: 'opera', months: [10, 11, 12, 1, 2, 3], standing: 0.3 },
  { text: 'Bought a small Madonna in Dresden from a man who swears that only the King has a better.', needs: 'art', cash: -900, standing: 0.3 },
  { text: 'Your wife gave a dinner for twenty-four. You were told who sat beside you and which duchy not to laugh at.', married: true, standing: 0.3 },
  { text: 'Took the family to church, and then to coffee in the garden at Charlottenburg, in that order, as your wife requires.', married: true },
  { text: 'Dined at the casino, played billiards until two, and was let in by the night watchman with his horn.', married: false, cash: -20 },
  { text: 'Walked through the warehouse on the Rhine quay where your father began. It smells of coffee and tar, as it always did.', background: 'rhinelander' },
  { text: 'Sat with the Cologne chamber of commerce until midnight. Seven men agreed that Berlin understands nothing.', background: 'rhinelander', standing: 0.2 },
  { text: 'An old shipper on the Rhine stopped you on the bridge of boats to say the railroad would ruin him. He holds forty shares in it.', background: 'rhinelander' },
  { text: 'The partners from Frankfurt dined with you at the bank. They asked after your health and looked at your ledgers.', background: 'berlinBanker', backed: true },
  { text: 'A privy councilor called at the counting-house to ask, for a friend, what one ought to buy.', background: 'berlinBanker', standing: 0.2 },
  { text: 'Went over a road\'s accounts line by line on a Sunday, for pleasure, and found the leak before supper.', background: 'berlinBanker' },
  { text: 'Rode over the estate with the bailiff. The rye is good, the roof is not, and the bank writes monthly.', background: 'junker', months: [4, 5, 6, 7, 8, 9] },
  { text: 'Shot over a neighbor\'s woods with six cousins, all of whom think railroads are for people in trade.', background: 'junker', months: [10, 11, 12, 1], standing: 0.3 },
  { text: 'Dined in the mess of your old regiment. They sang, and asked whether it is true that you own shares.', background: 'junker', standing: 0.3 },
];
