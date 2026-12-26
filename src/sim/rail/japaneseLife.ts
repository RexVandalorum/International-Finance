import type { Item, ItemId, Match } from './personal';
import type { Entry } from './social';
import type { Charity, Trip, Variant, VariantKind } from './spendingCatalog';

// How a rich man lived in the Japan of the eighties: a daimyo's garden bought
// from the daimyo, a Western house beside it that nobody slept in, tea bowls
// that cost more than either, and dancing lessons for the Rokumeikan.

export const JAPANESE_ITEMS: Record<ItemId, Item> = {
  rooms: { label: 'Rooms at an Inn in Kanda', blurb: 'Two matted rooms, a brazier and the inn\'s cooking. Respectable, and nobody calls on you there.', cost: 0, upkeep: 60, standing: 0, resale: 0 },
  townhouse: { label: 'A House on the Hill', blurb: 'A gate, a small garden, a storehouse that will not burn and a houseboy who is studying law. A man of business lives so.', cost: 20_000, upkeep: 200, standing: 8, resale: 0.7 },
  mansion: { label: 'A Daimyo\'s Mansion', blurb: 'A lord\'s old Edo residence, with a pond, a hill and four hundred stones, and a brick house in the corner for receiving foreigners.', cost: 160_000, upkeep: 900, standing: 20, resale: 0.7 },
  newport: { label: 'A Country Villa', blurb: 'A thatched roof, a view and rice land with tenants on it. A gentleman has somewhere to be retired in.', cost: 90_000, upkeep: 450, standing: 18, resale: 0.7 },
  yacht: { label: 'A Yacht', blurb: 'A schooner at Yokohama, among the foreign merchants who race them.', cost: 35_000, upkeep: 350, standing: 8, resale: 0.5 },
  railcar: { label: 'A Private Saloon Car', blurb: 'Your own car, with matting at one end and armchairs at the other, coupled to any train that runs over the common gauge.', cost: 8_000, upkeep: 90, standing: 5, resale: 0.5 },
  art: { label: 'Tea Bowls and Scrolls', blurb: 'The treasures of ruined lords and disestablished temples, going for a song. They hold their value.', cost: 40_000, upkeep: 0, standing: 8, resale: 1 },
  opera: { label: 'A Box at the Theater', blurb: 'Where the ministers\' wives can see you, and you them.', cost: 4_000, upkeep: 120, standing: 6, resale: 0 },
  trotters: { label: 'A Stable of Horses', blurb: 'Nambu horses, and a place in the field around the pond at Ueno.', cost: 18_000, upkeep: 220, standing: 7, resale: 0.5 },
  church: { label: 'Restore a Temple', blurb: 'New tiles on an old roof, and your name on the list by the gate. The pious forgive a great deal.', cost: 30_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
  university: { label: 'Endow a College', blurb: 'A school that bears your name for ever, in a country that has gone mad for schools.', cost: 300_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
};

export const JAPANESE_MATCHES: Record<Match, { label: string; blurb: string }> = {
  heiress: { label: 'An heiress', blurb: 'Her father, a sake brewer of Nada, sends her with eleven chests of clothes and a fortune.' },
  banker: { label: "A banker's daughter", blurb: 'Her family\'s house places your roads\' debentures a quarter-point cheaper.' },
  political: { label: "A viscount's daughter", blurb: 'Her father\'s old clansmen are in the ministries, and they look kindly on your charters.' },
  love: { label: 'A love match', blurb: 'No go-between, no money and no connections, but a happy home, a steadier name, and notoriety fades faster.' },
};

export const JAPANESE_NAMES = {
  brides: ['Tatsuko', 'Orie', 'Sadako', 'Michiko', 'Yasuko', 'Fumiko', 'Chiyo', 'Nobuko'],
  sons: ['Taro', 'Kenjiro', 'Seiichi', 'Tokujiro', 'Shinkichi', 'Eitaro', 'Masao', 'Kozo'],
  daughters: ['Hana', 'Kiku', 'Ume', 'Haruko', 'Tomiko', 'Sada', 'Yoshi', 'Toki'],
};

export const JAPANESE_VARIANTS: Record<VariantKind, Variant[]> = {
  newport: [
    { id: 'mukojima', name: 'A Cottage at Mukojima', blurb: 'A thatched gate by the Sumida, under the cherry trees. Poets call, and expect lunch.', cost: 9_000, upkeep: 80, standing: 5, resale: 0.7 },
    { id: 'hakone', name: 'A Villa at Hakone', blurb: 'Hot spring water piped into the house, and Fuji upside down in the lake.', cost: 25_000, upkeep: 160, standing: 9, resale: 0.7 },
    { id: 'oiso', name: 'A Villa at Oiso', blurb: 'Among the pines behind the beach, where the men who govern the country go to stop governing it for a week.', cost: 45_000, upkeep: 250, standing: 13, resale: 0.7, from: 1886 },
    { id: 'newport', name: 'An Estate in Kyoto', blurb: 'A stream led in from the lake canal, moss, and a gate that a tea master took nine months to approve.', cost: 90_000, upkeep: 450, standing: 18, resale: 0.7 },
  ],
  yacht: [
    { id: 'launch', name: 'A Pleasure Boat on the Sumida', blurb: 'A roof, paper lanterns, a boatman and a stove, for the fireworks in July.', cost: 1_500, upkeep: 25, standing: 3, resale: 0.5 },
    { id: 'coastal', name: 'A Schooner at Yokohama', blurb: 'Built at Yokosuka, with a crew of eight, for the races against the foreign clubs.', cost: 22_000, upkeep: 280, standing: 8, resale: 0.5 },
    { id: 'ocean', name: 'A Steam Yacht on the Inland Sea', blurb: 'An awning, a cook from Osaka and three thousand islands to steam between.', cost: 70_000, upkeep: 650, standing: 14, resale: 0.5 },
  ],
  railcar: [
    { id: 'business', name: 'A Directors\' Car', blurb: 'The company\'s inspection car, at your call.', cost: 3_500, upkeep: 45, standing: 3, resale: 0.5 },
    { id: 'palace', name: 'A Saloon Car', blurb: 'Matting at one end, armchairs at the other and a charcoal brazier between. You arrive rested.', cost: 8_000, upkeep: 90, standing: 5, resale: 0.5 },
    { id: 'hotel', name: 'A Car like the Emperor\'s', blurb: 'Gold lacquer outside, brocade inside, on the pattern of the one built at Kobe in 1876. You do not use the chrysanthemum.', cost: 24_000, upkeep: 230, standing: 9, resale: 0.5 },
  ],
  opera: [
    { id: 'yose', name: 'A Seat in the Storytelling Hall', blurb: 'Encho tells a ghost story in fifteen nights. You sit on the floor beside your own clerks.', cost: 300, upkeep: 8, standing: 1, resale: 0 },
    { id: 'noh', name: 'The Noh Stage at Shiba Park', blurb: 'Lord Iwakura and his friends have built it so that Noh shall not die. You may bring a cushion and keep your eyes open.', cost: 3_000, upkeep: 60, standing: 5, resale: 0 },
    { id: 'shintomi', name: 'The Shintomiza', blurb: 'Gaslight and Danjuro. The last word in modern theaters, and always one bad season from its creditors.', cost: 2_500, upkeep: 70, standing: 4, resale: 0, to: 1889 },
    { id: 'academy', name: 'The Kabukiza', blurb: 'The great new theater in Kobikicho. A box, a tea house to go with it, and the whole town below you.', cost: 4_000, upkeep: 120, standing: 6, resale: 0, from: 1889 },
  ],
  trotters: [
    { id: 'saddle', name: 'A Private Rickshaw', blurb: 'Black lacquer, your crest on the back, and the fastest runner in Nihonbashi.', cost: 60, upkeep: 12, standing: 1, resale: 0.5 },
    { id: 'pair', name: 'A Carriage and Pair', blurb: 'A brougham from Yokohama with two bays, and a groom who runs ahead shouting.', cost: 4_500, upkeep: 80, standing: 4, resale: 0.5 },
    { id: 'stable', name: 'A Racing Stable', blurb: 'A string for the course around Shinobazu Pond, which the Emperor attends. Generals will talk to a man about horses.', cost: 18_000, upkeep: 220, standing: 7, resale: 0.5 },
  ],
  church: [
    { id: 'parsonage', name: 'A Stone Lantern', blurb: 'Nine feet high at the shrine gate, with your name cut deep. You are remembered at festivals.', cost: 400, upkeep: 0, standing: 1, resale: 0, absolves: 1 },
    { id: 'chapel', name: 'A Village Shrine', blurb: 'Cypress and new thatch, for a village your line has made into a town.', cost: 6_000, upkeep: 0, standing: 2, resale: 0, absolves: 3 },
    { id: 'brownstone', name: 'A Temple Hall', blurb: 'New tiles on a hall that has leaked since the government took its rice land. The pious forgive a great deal.', cost: 30_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
    { id: 'cathedral', name: 'The Great Hall of Higashi Honganji', blurb: 'Burned in 1864 and rising again in Kyoto. The women of the parishes have cut off their hair to make ropes for the beams. A great subscriber is asked to sit in front.', cost: 280_000, upkeep: 0, standing: 16, resale: 0, absolves: 14 },
  ],
  university: [
    { id: 'womens', name: 'A School for Girls', blurb: 'English, arithmetic and the piano. The reformers think better of you, and so do their wives.', cost: 45_000, upkeep: 0, standing: 7, resale: 0, absolves: 5 },
    { id: 'institute', name: 'A School of Commerce', blurb: 'Bookkeeping by double entry, for merchants\' sons who have only ever used an abacus.', cost: 110_000, upkeep: 0, standing: 12, resale: 0, absolves: 9 },
    { id: 'university', name: 'A Private College', blurb: 'A brick hall, three foreign professors and a library that bears your name for ever, as Mr. Fukuzawa and Count Okuma have done.', cost: 300_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
  ],
};

export const JAPANESE_CHARITIES: Charity[] = [
  { id: 'alms', name: 'Rice for the Poor', blurb: 'A bag of rice to every house in the ward that needs one at the New Year.', cost: 1_200, standing: 1, absolves: 0 },
  { id: 'hospital', name: 'A Charity Hospital', blurb: 'A ward with the doctors of the Tokyo Charity Hospital, whose patroness is the Empress.', cost: 14_000, standing: 3, absolves: 4 },
  { id: 'asylum', name: 'The Tokyo Poorhouse', blurb: 'Mr. Shibusawa has run it for years and passes a large bag around at dinners. Fill it.', cost: 70_000, standing: 6, absolves: 10 },
];

export const JAPANESE_TRIPS: Trip[] = [
  { id: 'saratoga', name: 'A Season at Atami', blurb: 'Hot springs, plum blossom and three ministers in cotton robes, writing a constitution between baths.', cost: 1_200, standing: 2 },
  { id: 'europe', name: 'A Tour of the Old Capitals', blurb: 'Kyoto and Nara with a man who knows which abbots are short of money, and what is in their storehouses.', cost: 5_000, standing: 4, artDiscount: 0.15 },
  { id: 'nile', name: 'A Voyage around the World', blurb: 'San Francisco, New York, London and Marseille. You come home with a silk hat, opinions, and a photograph of yourself beside a very large engine.', cost: 14_000, standing: 6 },
];

/** What each of the great railroad men is like of an evening. `$` is his name as his friends say it. */
export const JAPANESE_WITH: Record<string, { call: string; entries: Entry[] }> = {
  shibusawa: { call: 'Shibusawa Eiichi', entries: [
    { text: 'Dined with $, who explained that the Analects and double-entry bookkeeping teach the same lesson. He had a copy of each.', standing: 0.3 },
    { text: 'Called on $ at the First National Bank. There were eleven men ahead of you, each with a company to found, and he saw them all.' },
  ] },
  iwasaki: { call: 'Iwasaki Yataro', entries: [
    { text: 'Went on the river with $, who had hired every boat on it and forty geisha. He asked you to join him in running the country\'s ships, by which he meant under him.' },
    { text: 'Drank with $ until the lamps were out. He does not lose his temper about anything but competition.', standing: 0.2 },
  ] },
  yanosuke: { call: 'Iwasaki Yanosuke', entries: [
    { text: 'Was shown $\'s library, which has more Chinese books in it than Peking will soon have. He read out a price list with the same pleasure.', standing: 0.3 },
    { text: 'Walked over a waste of grass by the palace moat with $. He says that he will build London on it.' },
  ] },
  yasuda: { call: 'Yasuda Zenjiro', entries: [
    { text: 'Rode third class with $. He says that he does so because there is no fourth.' },
    { text: 'Went through a failed bank\'s books with $, who whistled quietly and by dinner time owned it.' },
  ] },
  amamiya: { call: 'Amamiya Keijiro', entries: [
    { text: 'Tramped over the hills behind Hachioji with $, who spat blood, laughed, and showed you where the flour mill, the ironworks and the railroad would be.' },
    { text: 'Heard $ explain how to make a fortune and lose it three times. He is on the fourth.' },
  ] },
  nakamigawa: { call: 'Nakamigawa Hikojiro', entries: [
    { text: 'Heard $ on vacuum brakes for the length of a dinner. He will have no grade steeper than one in a hundred, and no director who asks why.', standing: 0.2 },
    { text: 'Walked the new line with $. He had been in England four years and had looked at everything.' },
  ] },
  matsumoto: { call: 'Matsumoto Jutaro', entries: [
    { text: 'Took the train to Sakai with $, who counted the passengers aloud and got a different answer at each station, always higher.' },
    { text: 'Dined with $ in Osaka. He was promoter of nine companies at the soup, and of ten by the rice.' },
  ] },
  fujita: { call: 'Fujita Denzaburo', entries: [
    { text: 'Was shown a tea bowl by $. He asked you to guess its price, and was sorry for you.', standing: 0.2 },
    { text: 'Dined with $ on the river at Osaka. Two generals from Choshu were already on the mats, and calling him by his boyhood name.' },
  ] },
  nezu: { call: 'Nezu Kaichiro', entries: [
    { text: 'Took tea with $, who used a bowl worth a house and told you what the charcoal had cost.', standing: 0.2 },
    { text: 'Met $ on the platform, on his way to look at a bankrupt brewery. He was in excellent spirits.' },
  ] },
  sengoku: { call: 'Sengoku Mitsugu', entries: [
    { text: 'Dined with $, who explained the government\'s railroad policy to the whole restaurant.' },
    { text: 'Walked a length of new track with $. He kicked a tie, and then he kicked the contractor.' },
  ] },
  koyata: { call: 'Iwasaki Koyata', entries: [
    { text: 'Heard $ play the cello in an orchestra that he pays for. It would have been wrong to say anything, and nobody did.', standing: 0.3 },
    { text: 'Rode with $ in a motorcar. It leaned.' },
  ] },
  kobayashi: { call: 'Kobayashi Ichizo', entries: [
    { text: 'Rode to Takarazuka with $, who counted the passengers, the cabbages and the empty lots, and wrote down a tune.' },
    { text: 'Ate rice curry with $ at the counter of his own store. He asked the man on the next stool what was wrong with it.', standing: 0.2 },
  ] },
  momosuke: { call: 'Fukuzawa Momosuke', entries: [
    { text: 'Dined with $ and Madame Sadayakko, who has died on the stage before two presidents and the Tsar.', standing: 0.2 },
    { text: 'Looked at a waterfall with $. He said that it was forty thousand horses, and nobody was riding them.' },
  ] },
  tsutsumi: { call: 'Tsutsumi Yasujiro', entries: [
    { text: 'Climbed a hill at Hakone with $ in the rain. He owns it, and the next one, and wished to know about the one after.' },
    { text: 'Met $ at a sale of a marquess\'s garden. He had bought the marquess\'s trees before the marquess knew it.' },
  ] },
  goto: { call: 'Goto Keita', entries: [
    { text: 'Shared a table with $, who asked you pleasantly how many of your own shares you held.' },
    { text: 'Took tea with $. He bought the tea things on the way out.' },
  ] },
  imamura: { call: 'Imamura Seinosuke', entries: [
    { text: 'Stood on the floor at Kabutocho with $, who once bought coins off a street stall and now moves the Exchange by scratching his ear.' },
    { text: 'Traveled with $, who has seen American railroads and says that ours are toys, though toys that pay.' },
  ] },
};

export const JAPANESE_ALONE: Entry[] = [
  { text: 'Ate beef from an iron pot in Asakusa with three bankers, as civilization requires. The gossip was better than the beef.', cash: -5, standing: 0.2 },
  { text: 'Lost forty yen at flower cards to a former samurai who used to be a worse player.', cash: -40 },
  { text: 'Won a round sum on the wrestling at Ekoin, on a man from Akita the size of a freight car.', months: [1, 5], cash: 80 },
  { text: 'Took the waters at Atami, where half the ministry sits up to its neck and speaks freely.', months: [1, 2, 12], cash: -80, standing: 0.4 },
  { text: 'Saw the cherry blossom at Ueno from a mat, among ten thousand people and eleven quarrels.', months: [4], cash: -6 },
  { text: 'Saw the maples in Kyoto. The abbot served tea, and mentioned the roof.', months: [11], cash: -30, standing: 0.2 },
  { text: 'Watched the fireworks from Ryogoku Bridge. The bridge creaked under the crowd the whole time.', months: [7, 8], cash: -10 },
  { text: 'Paid a hundred and twenty New Year calls in a silk hat, and drank spiced sake at most of them.', months: [1], standing: 0.3 },
  { text: 'Had yourself photographed in a frock coat with a hand on a plaster column. You have come out honest.', cash: -3, standing: 0.1 },
  { text: 'Danced a quadrille at the Rokumeikan with a minister\'s wife. Neither of you had any idea which foot.', from: 1883.9, to: 1887.5, standing: 0.5, cash: -10 },
  { text: 'Read what the Marumaru Chinbun had to say of you, looked at the drawing for some time, and laughed, eventually.' },
  { text: 'Went to a speech meeting on the rights of the people. The police stopped it at the word people.', to: 1890.9 },
  { text: 'Spent a week in bed with a chill. One doctor prescribed ginseng, the other quinine, and you recovered in spite of both.' },
  { text: 'Went up Fuji with a staff and a guide, and had it branded at every hut.', months: [7, 8], cash: -8 },
  { text: 'Heard Danjuro at the Shintomiza play an honest steward. Several bankers wept.', to: 1889, cash: -5 },
  { text: 'Sat up over sake with old comrades, settled the treaty question, and walked home by the canal.', cash: -4 },
  { text: 'Went to see the electric light on the Ginza. The whole town stood under it with its mouth open.', months: [11, 12], to: 1886 },
  { text: 'Sent eels, melons and a small envelope to thirty houses at midsummer, which is how these things are done.', months: [7], cash: -120, standing: 0.3 },
  { text: 'Climbed the Twelve Stories at Asakusa by electric elevator. The police stopped the elevator a few months later, and you are glad you went early.', from: 1890.9, to: 1891.4, standing: 0.1 },
  { text: 'Put out in the schooner from Yokohama with a party from the Navy Ministry and was the only one who dined.', needs: 'yacht', months: [5, 6, 7, 8], standing: 0.4 },
  { text: 'Took the private car down the line with a cook and two directors, and did a month\'s business between tunnels.', needs: 'railcar' },
  { text: 'Gave a garden party for three hundred. Four viscounts came, and one of them has written to ask for a loan.', needs: 'mansion', months: [4, 5, 10, 11], cash: -600, standing: 0.8 },
  { text: 'Sat through a whole day of theater in your own box, was seen there at every act, and ate two lunches.', needs: 'opera', standing: 0.3 },
  { text: 'Bought a tea caddy the size of an egg from a man who swears that Hideyoshi once gave a castle for it.', needs: 'art', cash: -400, standing: 0.3 },
  { text: 'Your wife received at home in a bustle from Paris. You were told who sat beside you, and to use the fork.', married: true, from: 1883, standing: 0.3 },
  { text: 'Took the family to the shrine, and then for sweet bean soup, in that order, as your wife requires.', married: true },
  { text: 'Dined in Yanagibashi, was sung to until two, and was let in by the night watchman with his clappers.', married: false, cash: -30 },
  { text: 'An old retainer walked in from the province to see how you were eating. He brought persimmons and would not sit down.', background: 'daimyo' },
  { text: 'Dined at the Peers\' Club. Forty former lords discussed coupons, and one of them asked what a coupon was.', background: 'daimyo', standing: 0.4 },
  { text: 'Your family\'s old castle is to be sold for timber. You went to look at it, and bought back one gate.', background: 'daimyo', cash: -90 },
  { text: 'Checked the shop\'s ledgers with your head clerk, who carried you on his back when you were four and still corrects your sums.', background: 'edoMerchant' },
  { text: 'Kept the feast of Ebisu at the shop in Nihonbashi. Forty apprentices ate sea bream and pretended to buy and sell the furniture.', background: 'edoMerchant', months: [10], standing: 0.2 },
  { text: 'Walked through the mill at midnight under the electric lamps. Nine thousand spindles, and not one of them stops for you.', background: 'cottonMan', from: 1886 },
  { text: 'Went over the price of Indian cotton with three other spinners until morning. You are agreed that it is an outrage.', background: 'cottonMan' },
  { text: 'Slept in the garden with the family and the servants under mosquito nets, as all Tokyo did, and listened to the ground.', from: 1923.7, to: 1923.95 },
  { text: 'Had your head clerk read you the new building rules for the capital. Your street is to be moved eleven feet to the north.', from: 1924.2, to: 1926 },
  { text: 'Bought a wireless set in a cabinet. The household knelt in front of it for the weather.', from: 1925.25, to: 1927, cash: -200 },
  { text: 'Walked down the Ginza to look at the bobbed hair. It walked up the Ginza to look at you.', from: 1926, to: 1931.7 },
  { text: 'Was taken to a cafe by your nephews. The waitresses sit down with you, and the bill sits down with you later.', from: 1926, to: 1931.7, cash: -60 },
  { text: 'Rode the subway from Asakusa to Ueno and back, and then again, on business.', from: 1928, to: 1930, standing: 0.1 },
  { text: 'Gave up your motor car for a month, to set an example in the matter of the gold. Your chauffeur walked behind you with the umbrella.', from: 1929.7, to: 1930.5, standing: 0.4 },
  { text: 'Did mental arithmetic with your grandson on the price of silk. He asked if it could go below nothing.', from: 1930.4, to: 1931.7 },
  { text: 'Had a policeman put at your gate, at the policeman\'s suggestion. He would like it understood that it is nothing in particular.', from: 1930.9, to: 1931.7 },
  { text: 'Had steel put in the back of the motor car, like everybody. It goes up hills more slowly, and so do you.', from: 1932.2, to: 1933, cash: -300 },
  { text: 'Danced to the Tokyo Ondo in the square with the whole ward, in a cotton robe, at an age when it is noticed.', months: [7, 8], from: 1933.5, to: 1937 },
  { text: 'Saw Babe Ruth hit two over the fence at Meiji Park in the rain. He played first base under a paper umbrella.', from: 1934.85, to: 1934.95, cash: -5 },
  { text: 'Lunched on one salted plum in a square of rice, which is the flag, for the good of the country. It is on the first of each month.', from: 1939.7, to: 1943 },
  { text: 'Gave the gold watch and your wife\'s combs to the nation, and got a receipt.', from: 1939, to: 1942, cash: -150, standing: 0.4 },
  { text: 'Were fitted for the national civilian dress. It is khaki, it does for weddings, and the tailor apologized.', from: 1940.9, to: 1944 },
  { text: 'Passed buckets from hand to hand in a line with the other nine households. The widow at number four is in command.', from: 1941.8, to: 1945.2 },
  { text: 'Dug a hole in the garden, on instructions, and sat in it. There were camellias coming down over the edge.', from: 1943.6, to: 1945.3 },
  { text: 'Had a letter from the grandchildren in the temple they were sent to. It says that they are well and that there is plenty to eat. The schoolmaster reads the letters.', from: 1944.7, to: 1945.6 },
  { text: 'Sold a scroll to a farmer for a sack of potatoes. He held it to the light, and said that he would take the frame as well.', from: 1944, to: 1945.6 },
];
