import { JAPAN } from './era';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Eleven years of Japanese history as a railroad man read of it, from the
// month Count Matsukata was given the treasury to the law that gave the state
// back the building of main lines. The lines open and the companies are founded
// on their own calendar (scenarios/japaneseCalendar.ts), the deflation and the
// boom are told in japan.ts, and the Diet is opened there. This is the world
// around them.

interface JapaneseEvent {
  scenario: string;
  id: string;
  year: number;
  month: number;
  run: (state: RailGameState, news: RailNews[]) => void;
}

const at = (id: string, year: number, month: number, run: JapaneseEvent['run']): JapaneseEvent => ({ scenario: JAPAN, id, year, month, run });
/** News and nothing else. */
const say = (id: string, year: number, month: number, text: string, kind: RailNews['kind'] = 'event'): JapaneseEvent => at(id, year, month, (_s, news) => void news.push({ kind, text }));

/** What a piece of news does to the shares of the lines it is about. */
function hit(state: RailGameState, by: number, ...roads: string[]): void {
  for (const id of roads) {
    const c = state.companies[id];
    if (c && !c.crown) c.price = Math.max(1, Math.round(c.price * by * 8) / 8);
  }
}

/** Move how these governments feel about railroads. */
function mood(state: RailGameState, by: number, ...bodies: string[]): void {
  for (const b of bodies) {
    const l = state.legislatures?.[b];
    if (l) l.mood = Math.max(-1, Math.min(1, l.mood + by));
  }
}

/** Roads with track at any of these towns, and the harm done to it. Returns yours among them. */
function wreck(state: RailGameState, by: number, ...towns: string[]): string[] {
  const { network } = worldOf(state);
  const mine: string[] = [];
  for (const rr of network.railroads.values()) {
    const c = state.companies[rr.id];
    if (!c || !rr.segments.some((s) => towns.includes(s.from) || towns.includes(s.to))) continue;
    c.condition = Math.max(0.2, c.condition - by);
    if (c.controller === 'player') mine.push(rr.short);
  }
  return mine;
}

export const JAPANESE_TIMELINE: JapaneseEvent[] = [
  say('jp-nippon-charter', 1881, 12, 'The Nippon Railway has its charter for Tokyo to Aomori. The government will lend its engineers, give the land free of tax, and pay eight percent on the shares until the trains can. Four hundred and sixty peers have put their names down, some of them after a visit from Prince Iwakura.', 'building'),
  say('jp-ito-sails', 1882, 3, 'Ito Hirobumi sails for Europe to look for a constitution. He is expected to find it in Berlin.', 'politics'),
  at('jp-itagaki', 1882, 4, (s, news) => {
    mood(s, -0.05, 'Gifu', 'Kochi');
    news.push({ kind: 'politics', text: 'Itagaki Taisuke, who leads the Liberals, is stabbed by a schoolteacher outside a hall in Gifu. He lives. By the time the story reaches Tokyo he has said that Itagaki may die but liberty never will, and he is content to have said it.' });
  }),
  say('jp-horse-tram', 1882, 6, 'A horse tramway opens from Shimbashi to Nihonbashi. The cars came from England and the manure is everybody\'s. The rickshaw men have held a meeting.'),
  say('jp-seoul', 1882, 7, 'Unpaid soldiers in Seoul have burned the Japanese legation and killed the officer who was training their rivals. The minister put to sea in a small boat. The government will want steamers, and there is only one man who has them.'),
  say('jp-boj', 1882, 10, 'The Bank of Japan opens beside the Eitai Bridge. It will be the only bank that prints money. The hundred and fifty-three national banks, each of which prints its own, have twenty years to stop.', 'market'),
  at('jp-fukushima-riot', 1882, 11, (s, news) => {
    mood(s, -0.15, 'Fukushima');
    news.push({ kind: 'politics', text: 'Governor Mishima of Fukushima wants roads and has made every family work on them one day a month without pay. Several thousand farmers go to the police station at Kitakata about it. The whole assembly is arrested.' });
  }),
  at('jp-union-transport-starts', 1883, 1, (s, news) => {
    if (s.baronCash.iwasaki !== undefined) s.baronCash.iwasaki = Math.round(s.baronCash.iwasaki! * 0.9);
    news.push({ kind: 'market', text: 'The Union Transport Company begins to run against Mitsubishi with new ships from the Clyde and the government\'s money. Mr. Iwasaki cuts the fare from Yokohama to Kobe, and gives a towel with every ticket.' });
  }),
  at('jp-iwakura-dies', 1883, 7, (s, news) => {
    hit(s, 0.95, 'jp-nippon');
    news.push({ kind: 'politics', text: 'Prince Iwakura is dead of a cancer of the throat, a week before the first trains are to run to Kumagaya. He made one thing of the peers\' bonds and the country\'s railroads, and did not see it move.' });
  }),
  say('jp-rokumeikan', 1883, 11, 'The Deer Cry Pavilion opens in Tokyo, so that foreigners may see Japanese ladies waltz. The band is good. A visitor says that the building reminds him of the casino at a French watering place, which was the hope.'),
  say('jp-nakasendo-bonds', 1883, 12, 'The government will build its trunk line from Tokyo to Kyoto through the mountains, where no enemy\'s guns can reach it, and sells twenty millions of bonds for the purpose. Nobody has walked the whole of the route with a level.', 'building'),
  at('jp-gunma-plot', 1884, 5, (s, news) => {
    mood(s, -0.1, 'Gunma');
    news.push({ kind: 'event', text: 'Farmers in Gunma, sold up by moneylenders, meant to seize the ministers and generals coming to open the railroad at Takasaki. The opening was put off, so they went home, came back later and burned a moneylender\'s house.' });
  }),
  say('jp-emperor-takasaki', 1884, 6, 'The Emperor opens the line from Ueno to Takasaki in person, and rides on it. The silk that took four days to reach Yokohama takes one.', 'building'),
  say('jp-peerage', 1884, 7, 'Japan has princes, marquesses, counts, viscounts and barons. The old lords are given the ranks their rice entitled them to, and the men who abolished the old lords have given themselves some too.', 'politics'),
  at('jp-chichibu', 1884, 11, (s, news) => {
    mood(s, -0.15, 'Saitama', 'Nagano');
    wreck(s, 0.02, 'jp-kumagaya');
    news.push({ kind: 'event', text: 'Five thousand farmers of Chichibu rise against their debts. Silk has lost half its price in two years and the lenders have not lost any of theirs. They hold the valley for ten days. The troops that put them down come from Tokyo by the Nippon Railway, which had not occurred to them.' });
  }),
  say('jp-kapsin', 1884, 12, 'A palace revolution in Seoul, made with the help of the Japanese legation, lasts three days. The Chinese garrison ends it, and the legation burns down again.'),
  say('jp-lunch-box', 1885, 7, 'At Utsunomiya an innkeeper sells the passengers two balls of rice with a salt plum, wrapped in a bamboo leaf, for five sen. The railroads had not thought of that.'),
  at('jp-nyk-founded', 1885, 10, (s, news) => {
    if (s.baronCash.yanosuke !== undefined) s.baronCash.yanosuke = Math.round(s.baronCash.yanosuke! * 1.3);
    news.push({ kind: 'market', text: 'Mitsubishi and the Union Transport, which have been carrying passengers at a loss and running races through fog, are made into one line, the Nippon Yusen Kaisha. The government guarantees it eight percent. It is found that Mr. Iwasaki had been buying the other company\'s shares.' });
  }),
  say('jp-cabinet', 1885, 12, 'The old council, with its ministers of the left and of the right, is done away with after twelve hundred years. Japan has a Cabinet, and Count Ito, a farmer\'s son, is the first prime minister.', 'politics'),
  at('jp-silver', 1886, 1, (s, news) => {
    s.creditCrunch = 0;
    news.push({ kind: 'market', text: 'The government\'s paper is as good as silver from this month. It took Count Matsukata four years, a fall of a third in the price of rice, and a tenth of the farmers of the country. Money can be borrowed at Osaka at seven percent and the bankers do not know what to do with it.' });
  }),
  say('jp-tokaido-chosen', 1886, 7, 'Mr. Inoue has walked the mountain route and come back. The trunk line will go by the coast, by the old Tokaido. It will cost half as much and be done in three years. He told Count Ito that he would answer for it with his stomach, and he had brought a sword.', 'building'),
  at('jp-cholera', 1886, 8, (s, news) => {
    s.economy = Math.max(0.74, s.economy - 0.01);
    news.push({ kind: 'event', text: 'Cholera again. More than a hundred thousand people will have died of it by the cold weather. Trains are stopped at the edge of the infected prefectures and the cars are washed with carbolic.' });
  }),
  say('jp-normanton', 1886, 10, 'The British steamer Normanton has gone down off Kishu. Her captain and all her European crew got away in the boats, and all twenty-five of the Japanese passengers were drowned. A consul finds that nobody is to blame. The whole country learns the words extraterritorial jurisdiction.'),
  at('jp-boom', 1887, 6, (_s, news) => {
    news.push({ kind: 'market', text: 'Everyone in Kabutocho is promoting something. In one week there are prospectuses for nine railroads, six spinning mills, a horse insurance company and a tunnel to an island. The shares are bought for the first payment down, by people who mean to have sold them before the second.' });
  }),
  say('jp-peace-ordinance', 1887, 12, 'Five hundred and seventy politicians are given three days to go and live more than seven miles from the palace. Several of them take the train to Yokohama, which is eighteen.', 'politics'),
  say('jp-standard-time', 1888, 1, 'From New Year\'s Day it is the same time all over Japan, by a meridian that passes through Akashi. The railroads asked for it. Kyushu gets up earlier and complains.'),
  say('jp-sanyo-grades', 1888, 6, 'The president of the Sanyo will have no grade steeper than one foot in a hundred anywhere on his line, and has sent back three surveys. The directors have begun to call him One in a Hundred, and not when he is in the room.', 'building'),
  say('jp-bandai', 1888, 7, 'Mount Bandai in Fukushima blows its northern side off on a clear morning. Eleven villages are under it and nearly five hundred people. The Nippon Railway runs excursions.'),
  say('jp-abt', 1888, 9, 'Between Yokokawa and Karuizawa the railroad stops at the foot of the Usui Pass and starts again at the top. A horse tramway goes between them by ninety-one bends. The Bureau is studying a German system with teeth.', 'building'),
  at('jp-constitution', 1889, 2, (s, news) => {
    s.market *= 1.02;
    news.push({ kind: 'politics', text: 'The Emperor hands down a constitution on the eleventh of February, in the snow. A baker in Ginza is selling a cake of it. The Minister of Education, who went to the shrine at Ise and is said to have lifted a curtain with his cane, is stabbed on his own doorstep as he sets out for the ceremony.' });
  }),
  say('jp-lavatory', 1889, 5, 'An official of the Imperial Household got down from a Tokaido train at Fujieda to look for a lavatory, tried to catch it again as it left, and fell under it. The government\'s railroad will have lavatories on its trains.'),
  say('jp-tokaido-done', 1889, 7, 'The last rails are down beside Lake Biwa, and a train leaves Shimbashi for Kobe. It takes twenty hours and five minutes, and three yen and seventy-six sen in the third class. A walking man used to allow a fortnight.', 'building'),
  at('jp-totsukawa', 1889, 8, (s, news) => {
    wreck(s, 0.04, 'jp-wakayama', 'jp-nara', 'jp-takada', 'jp-oji');
    news.push({ kind: 'event', text: 'A typhoon stops over the Kii Mountains. The hills come down into the Totsukawa in a thousand places. Two thousand five hundred of the people who are left will be moved to Hokkaido, and given a piece of forest with the old village\'s name.' });
  }),
  say('jp-okuma-bomb', 1889, 10, 'A young man throws a bomb at Count Okuma\'s carriage outside the Foreign Ministry and cuts his own throat. The Count loses a leg, and the new treaties, which would have put foreign judges on the bench, are lost as well.', 'politics'),
  at('jp-crash', 1890, 1, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 5);
    s.market *= 0.94;
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    hit(s, 0.95, 'jp-ryomo', 'jp-kansai', 'jp-osaka-railway', 'jp-kobu', 'jp-kyushu');
    news.push({ pop: 'panic', kind: 'market', text: 'The calls have come due. Forty new companies want the next payment on their shares in the same month, the rice harvest was bad, and silk is not selling in New York. The banks have lent on shares until they have nothing else, and stop. In Kabutocho a share with money still to pay on it can be had for nothing by anyone who will take it.' });
  }),
  say('jp-rice-riots', 1890, 4, 'Rice is at nine yen and women in Toyama have stopped the carts taking it to the harbor. In Shitaya in Tokyo a family sells its floor.'),
  say('jp-exhibition', 1890, 4, 'The third industrial exhibition opens in Ueno Park. An American electric tramcar runs three hundred yards back and forth with nothing pulling it, for two sen, and the line to ride on it goes round the lotus pond.'),
  at('jp-boj-shares', 1890, 5, (s, news) => {
    s.creditCrunch = Math.min(s.creditCrunch, 1);
    hit(s, 1.04, 'jp-nippon', 'jp-sanyo', 'jp-kyushu', 'jp-ryomo', 'jp-kansai');
    news.push({ kind: 'market', text: 'The Bank of Japan will lend to the banks on the shares of the better railroads, as if they were government bonds. The panic stops the same afternoon. Nobody at the Bank says how the banks are ever to be weaned of it.' });
  }),
  say('jp-ertugrul', 1890, 9, 'The Turkish frigate Ertuğrul is wrecked off Kashino Point in a typhoon with more than five hundred men. The people of a fishing village carry sixty-nine of them up the cliff on their backs and give them the hens they were keeping for the winter.'),
  say('jp-tower', 1890, 11, 'A twelve-story tower opens in Asakusa with the first electric elevator in Japan. The police will stop the elevator within the year. From the top you can see smoke in every direction, which is new.'),
  say('jp-telephone', 1890, 12, 'The telephone is open between Tokyo and Yokohama, with a hundred and ninety-seven subscribers. Many who could afford it have declined, on the ground that cholera might come down the wire.'),
  at('jp-diet-burns', 1891, 1, (s, news) => {
    s.market *= 0.99;
    news.push({ kind: 'politics', text: 'The Diet building has burned down, two months old. The Ministry blames the electric light. The Tokyo Electric Light Company sues for libel, and the palace turns its lamps off to be safe.' });
  }),
  at('jp-otsu', 1891, 5, (s, news) => {
    s.market *= 0.96;
    news.push({ kind: 'event', text: 'The Tsar\'s son has been cut on the head at Otsu, by a policeman who was there to guard him. Two rickshaw men saved him. The Emperor goes down by special train the same night to apologize. The country waits a week to learn if there is to be a war.' });
  }),
  at('jp-purchase-plea', 1891, 9, (_s, news) => {
    news.push({ kind: 'finance', text: 'The chambers of commerce ask the government to buy the private railroads, which three years ago would not have sold at any price. The Cabinet puts a bill for it before the Diet. The Diet, which was elected to spend less, will not look at it.' });
  }),
  at('jp-nobi', 1891, 10, (s, news) => {
    const mine = wreck(s, 0.25, 'jp-gifu', 'jp-ogaki', 'jp-nagoya');
    s.economy = Math.max(0.74, s.economy - 0.015);
    news.push({ ...(mine.length ? { pop: 'disaster' as const } : {}), kind: 'event', text: `At twenty-two minutes to seven in the morning of the twenty-eighth the plain of Nobi drops and slides. Seven thousand people are dead in Gifu and Aichi, and the new brick buildings fell first. The great iron bridge over the Nagara, not five years old, lies in the river.${mine.length ? ` Your ${mine.join(' and your ')} has track in the middle of it.` : ''}` });
  }),
  say('jp-diet-dissolved', 1891, 12, 'The Navy Minister tells the Diet that the country would be nowhere without the men of Satsuma and Choshu. The rest of his speech cannot be heard. The budget is cut again, and the Diet is sent home.', 'politics'),
  say('jp-nippon-takes-trains', 1892, 4, 'The Nippon Railway has begun to hire its own enginemen. The Bureau has built its line and run its trains for nine years, and hands them over a depot at a time.', 'building'),
  at('jp-construction-law', 1892, 6, (s, news) => {
    mood(s, -0.05, 'the Diet');
    news.push({ kind: 'politics', text: 'The Railway Construction Law is passed. Thirty-three lines are named in it that the state will build, or let others build only with the Diet\'s leave, and a council will say in what order. Every member finds that his own district\'s line is of military importance.' });
  }),
  say('jp-end-of-age', 1892, 12, 'The year ends with thirteen hundred miles of private railroad in Japan and five hundred and fifty of the state\'s. Twelve years ago there were none and ninety-eight. The Bureau has not forgiven it.', 'building'),
];
