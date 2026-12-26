import { JAPAN } from './era';
import { federal } from './federal';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Sixty-four years of Japanese history as a railroad man read of it, from the
// month Count Matsukata was given the treasury to the Emperor's voice on the
// wireless, with the law of 1892, the wars, five panics and an empire between. The
// lines open and the companies are founded on their own calendar
// (scenarios/japaneseCalendar.ts), the deflation and the booms are told in
// japan.ts, and the Diet is opened there. The armies move in germanWars.ts, and
// the act of 1906 is in japanPurchase.ts. The wide gauge has gaugeBill.ts, and
// the rice riots of 1918 have riceRiots.ts. The earthquake is in kantoQuake.ts,
// the bank panic and the gold in bankPanic.ts. The orders of the war years are in
// warOrders.ts, the raids in airRaids.ts and the end in japanEnds.ts. This is the
// world around them.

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
  say('jp-emperor-ships', 1893, 2, 'The Diet will not pay for warships. The Emperor says that he will eat a tenth less for six years and give the difference to the navy, and that he expects his officials to do the same. The Diet pays for the warships.', 'politics'),
  say('jp-usui', 1893, 4, 'Trains climb the Usui Pass on a rack, by twenty-six tunnels, at the pace of a man running for one. The crews lie down on the footplate to find air. A curtain is drawn across the mouth of each tunnel behind the train, so that the smoke does not follow it up.', 'building'),
  say('jp-kobe-engine', 1893, 6, 'The government\'s shops at Kobe have built a locomotive, the first in Japan. Mr. Trevithick drew it. His grandfather built the first in the world, and had about as much thanks for it.', 'building'),
  say('jp-fukushima-ride', 1893, 6, 'Major Fukushima is home from Berlin, where he was attaché. He came on a horse. It took him sixteen months, by Moscow, Omsk and Mongolia, and he counted the sleepers of the Tsar\'s new railroad on the way.'),
  say('jp-company-law', 1893, 7, 'The Commercial Code is in force for companies at last. A company is a company, its directors are answerable, and its accounts must be shown to anyone who has a share. The Mitsui and the Mitsubishi have become partnerships, so as not to have any shares.', 'finance'),
  say('jp-bombay', 1893, 11, 'The Nippon Yusen Kaisha and the spinners of Osaka send a steamer to Bombay for cotton. The P. and O., which has always carried it, cuts its freight from seventeen rupees to one and a half.', 'market'),
  say('jp-kim', 1894, 3, 'Kim Okgyun, who tried to make Korea modern in three days and has lived in Japan for ten years since, is shot in a hotel in Shanghai. China sends his body home to be cut up. The papers want to know what the government means to do.'),
  say('jp-tokyo-quake', 1894, 6, 'An earthquake in Tokyo brings down chimneys and kills thirty-one people. The architects note that brick was the trouble again.'),
  say('jp-treaty-1894', 1894, 7, 'England signs a new treaty. In five years her subjects will be tried in Japanese courts, like anybody else. It has taken twenty-three years, a ballroom and a constitution.', 'politics'),
  at('jp-war-china', 1894, 8, (s, news) => {
    s.market *= 0.94;
    news.push({ kind: 'event', text: 'Japan is at war with China over Korea. The railroad stops at Hiroshima, so the army will start from there. Contractors lay four miles of track from the station to the harbor at Ujina in seventeen days, and the first division goes down it on the eighteenth.' });
  }),
  say('jp-hiroshima-court', 1894, 9, 'The Emperor has moved to Hiroshima to be near the army. He has one room, will not have an armchair because the soldiers have none, and gets up when dispatches come. The fleet has beaten the Chinese off the Yalu.'),
  say('jp-port-arthur', 1894, 11, 'Port Arthur has fallen in a day. There are lanterns in every street. The correspondents of the New York and London papers write that the troops went on killing in the town for three days after, people who had no weapons. The government says that the men found their comrades\' heads on poles.'),
  say('jp-kyoto-tram', 1895, 2, 'Electric cars run in the streets of Kyoto, the first in Japan, on power from the water of Lake Biwa. A boy runs in front of each to tell people that it is coming.', 'building'),
  at('jp-shimonoseki', 1895, 4, (s, news) => {
    s.market *= 1.03;
    hit(s, 1.03, 'jp-sanyo', 'jp-kyushu', 'jp-nippon');
    news.push({ kind: 'event', text: 'Peace is signed at Shimonoseki. China gives up Taiwan and the point of land with Port Arthur on it, and will pay two hundred million taels. A young man has shot Li Hongzhang in the face, and Marquis Ito was ashamed into asking for rather less.' });
  }),
  at('jp-three-powers', 1895, 5, (s, news) => {
    s.market *= 0.98;
    news.push({ kind: 'event', text: 'Russia, Germany and France advise Japan, as friends, to give Port Arthur back. They have ships at Chefoo with the canvas off the guns. Japan gives it back for thirty million taels. There is an old Chinese phrase for sleeping on firewood and licking gall, and it is in every newspaper.' });
  }),
  say('jp-queen-min', 1895, 10, 'Japanese ruffians and soldiers have gone into the palace at Seoul before dawn and murdered the Queen of Korea. The Japanese minister had arranged it. He and forty-seven others are brought home and tried at Hiroshima, and all of them are let go.'),
  at('jp-mania-1895', 1895, 11, (s, news) => {
    s.creditCrunch = 0;
    news.push({ kind: 'market', text: 'The first of China\'s money has come, in gold, and lies in the Bank of England. It is to be spent on ships and guns, and everyone in Osaka means to be standing near when it is. There are petitions for railroads by the hundred. If all were built, Japan would have more track than France, most of it side by side.' });
  }),
  say('jp-tosa-maru', 1896, 3, 'The Tosa Maru sails from Yokohama for London and Antwerp with a band playing. She was built on the Clyde and has a Scottish captain. The flag, at any rate, is new to those waters.', 'market'),
  at('jp-tsunami', 1896, 6, (s, news) => {
    wreck(s, 0.03, 'jp-hachinohe', 'jp-kamaishi', 'jp-ishinomaki');
    mood(s, -0.03, 'Iwate');
    news.push({ kind: 'event', text: 'On the evening of the boys\' festival the sea went out along the coast of Sanriku, and came back as high as a pagoda. Twenty-two thousand people are dead. Fishermen who were twenty miles out felt nothing, and came home in the morning through the wreckage of their houses.' });
  }),
  say('jp-express-1896', 1896, 9, 'The government runs an express between Shimbashi and Kobe in a little over seventeen hours. There is still nothing to eat on it, but at the stations a boy will sell you rice and pickles in a wooden box through the window.', 'building'),
  at('jp-ashio', 1897, 3, (s, news) => {
    mood(s, -0.03, 'Tochigi', 'Gunma');
    news.push({ kind: 'politics', text: 'Two thousand farmers from the Watarase are walking to Tokyo in straw hats. The copper mine at Ashio has killed their river, their rice and their silkworms. The police stop most of them at the edge of the city. The government orders the mine to build filters.' });
  }),
  at('jp-gold', 1897, 10, (s, news) => {
    const f = federal(s);
    if (!f.passed.includes('resumption')) f.passed.push('resumption');
    f.bills = f.bills.filter((b) => b.id !== 'resumption');
    news.push({ kind: 'finance', text: 'The yen is gold from the first of October. China\'s indemnity made it possible, and Count Matsukata made it happen, against the spinners, the silk men and most of the professors. A yen is now two shillings and a halfpenny in London, and a Japanese bond can be sold there to people who could not find Japan.' });
  }),
  at('jp-nuttari', 1897, 11, (s, news) => {
    const c = s.companies['jp-hokuetsu'];
    if (c) c.condition = Math.max(0.2, c.condition - 0.1);
    hit(s, 0.95, 'jp-hokuetsu');
    mood(s, -0.04, 'Niigata');
    news.push({ kind: 'event', railroad: 'jp-hokuetsu', text: 'The station for Niigata has been put on the wrong side of the river, at Nuttari. In the night before it was to open somebody blew up the bridge and the engine shed with dynamite. The town\'s leading citizens are arrested in their crested coats, and carry flowers to prison.' });
  }),
  say('jp-ironworkers', 1897, 12, 'A thousand metal workers in Tokyo have founded a union, the first in Japan. The man behind it learned about them washing dishes in San Francisco.'),
  at('jp-strike-1898', 1898, 2, (s, news) => {
    const c = s.companies['jp-nippon'];
    if (c && !c.crown) c.treasury -= 60_000;
    hit(s, 0.96, 'jp-nippon');
    news.push({ kind: 'event', railroad: 'jp-nippon', text: 'The enginemen of the Nippon Railway want to be called something better than drivers, and paid like clerks. The company dismissed ten of them for saying so. On the twenty-fourth four hundred men put out their fires, and no train moves between Tokyo and Aomori for four days. They have won everything they asked for.' });
  }),
  at('jp-tight-1898', 1898, 4, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 3);
    news.push({ kind: 'market', text: 'Money has run out again. Rice is at fifteen yen, the calls of a hundred new companies are falling due, and everything bought with China\'s gold turns out to have been bought abroad. The Bank of Japan buys back government bonds to put some notes into the street.' });
  }),
  say('jp-okuma-cabinet', 1898, 7, 'Count Okuma is prime minister and Count Itagaki has the Home Ministry. It is the first government made by a party, and it has two of them in it. Their followers have divided the prefectures, the ministries and the messengers\' places evenly, and each side has counted.', 'politics'),
  say('jp-okuma-falls', 1898, 10, 'The Minister of Education said in a speech that if Japan were a republic the Mitsui would be president. It was a compliment to nobody. The government of the parties has fallen after four months, before the Diet could meet.', 'politics'),
  at('jp-purchase-1899', 1899, 2, (s, news) => {
    hit(s, 1.03, 'jp-nippon', 'jp-sanyo', 'jp-kyushu', 'jp-kansai', 'jp-hokuetsu', 'jp-kobu');
    news.push({ kind: 'politics', text: 'The Lower House resolves that the railroads should belong to the state. A committee names nine that it would begin with. The idea is popular with the army, which wants the lines, and with shareholders, who would like to be rid of them, and it will cost two hundred million yen, which nobody has.' });
  }),
  say('jp-dining-car', 1899, 5, 'The Sanyo has put a dining car on its express from Kyoto to Mitajiri, the first in Japan. It is for first and second class only, and serves beef, bread and beer. Third class may smell it.', 'building'),
  say('jp-treaty-ports', 1899, 7, 'From the seventeenth a foreigner may live where he likes in Japan, and be locked up there. The clubs at Yokohama and Kobe have held a melancholy dinner. The new prison has been given beds and a stove.', 'politics'),
  at('jp-railroad-acts', 1900, 3, (s, news) => {
    mood(s, -0.03, 'the Diet');
    news.push({ kind: 'politics', text: 'Two new laws tell a private railroad what gauge to use, what fares to post, how to keep its books and when to have its boilers looked at. A third, passed the same month, makes it a crime to talk a man into going on strike.' });
  }),
  say('jp-sleeping-car', 1900, 4, 'The Sanyo has a sleeping car with sixteen berths in it. The Sanyo also has boys in red caps to carry bags, cushions for rent and mosquito nets in summer. It has to. The steamers go to the same places for less.', 'building'),
  say('jp-railroad-song', 1900, 5, 'Children all over the country are singing the names of the stations. The Railroad Song has sixty-six verses from Shimbashi to Kobe, and there are four more books of it. The publisher hired a band and sent it up and down the line in a train.'),
  say('jp-boxers', 1900, 7, 'The legations in Peking are besieged by the Boxers. Eight nations send troops, and Japan sends the most. The others remark on how well they march, and look at them a second time.'),
  say('jp-seiyukai', 1900, 9, 'Marquis Ito, who has spent twenty years keeping parties out of the government, has founded one. The old Liberals have come into it in a body. A man who used to be a Liberal has written the party\'s obituary and signed it.', 'politics'),
  say('jp-yawata', 1901, 2, 'The government\'s ironworks at Yawata in Kyushu blows in its furnace. It was built by Germans with China\'s money, will burn the coal of the Chikuho, and is meant to roll the country\'s rails. The first iron is bad and the first year is worse.', 'market'),
  at('jp-bank-runs', 1901, 4, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 5);
    s.market *= 0.95;
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    hit(s, 0.96, 'jp-kansai', 'jp-sanyo', 'jp-kyushu', 'jp-nankai', 'jp-hankaku', 'jp-kyoto-railway');
    news.push({ pop: 'panic', kind: 'market', text: 'The Seventy-Ninth Bank at Osaka has shut its doors, and there is a crowd outside every other bank in the city by noon. It spreads to Kyoto, Nagoya and Kyushu in a week. The banks had lent on shares again. The Bank of Japan sends notes by special train, and has the boxes carried in by the front.' });
  }),
  say('jp-straits', 1901, 5, 'The Sanyo is at Shimonoseki. A man may go from Tokyo to Nagasaki by rail with one ferry in the middle, and from Aomori if he has the time. The company is building a hotel for him to wait in.', 'building'),
  say('jp-hoshi', 1901, 6, 'Hoshi Toru, the strongest man in the Seiyukai and in the city council of Tokyo, has been stabbed at the town hall by a fencing master who disapproved of him. He was said to have taken money for everything. He is found to have left nothing but debts and a good library.', 'politics'),
  say('jp-tanaka', 1901, 12, 'Tanaka Shozo, who has given up his seat in the Diet over the poisoned river, runs at the Emperor\'s carriage with a petition in his hand. A lancer falls off his horse. The police let the old man go in the evening, and call him mad, which saves a trial.', 'politics'),
  say('jp-hakkoda', 1902, 1, 'Two hundred and ten men of the Aomori regiment set out into the Hakkoda Mountains to practice for a war in a cold country. Eleven are alive. One of them was found standing upright in the snow, frozen too stiff to lie down, and was still able to report.'),
  at('jp-alliance', 1902, 2, (s, news) => {
    s.market *= 1.03;
    news.push({ kind: 'politics', text: 'England has made an alliance with Japan. It is the only one she has with anybody. There are torchlight processions, and the bankers have noticed that the London market is now a friend of the family.' });
  }),
  at('jp-fare-war', 1902, 8, (s, news) => {
    const c = s.companies['jp-kansai'];
    if (c && !c.crown) c.treasury -= 40_000;
    hit(s, 0.95, 'jp-kansai');
    news.push({ kind: 'market', railroad: 'jp-kansai', text: 'Two trains go from Nagoya to Osaka, the government\'s and the Kansai\'s. The Kansai cut the return fare from two yen thirty to two yen. The government went to one yen forty-seven. The Kansai has now gone to one yen fifty and gives everybody a fan.' });
  }),
  say('jp-exhibition-1903', 1903, 3, 'The fifth industrial exhibition opens at Osaka. More than four million people will come, nearly all by train. There is a refrigerator to walk about in, a water chute, and an American motor car, and in a tent outside the gate people from Taiwan, Hokkaido and Okinawa have been put on show. Okinawa has complained.'),
  say('jp-professors', 1903, 6, 'Seven professors of the Imperial University call on the prime minister and tell him to go to war with Russia. Her troops are still in Manchuria, and her railroad now goes all the way there, except for a lake.', 'politics'),
  at('jp-lunch-war', 1903, 10, (s, news) => {
    const c = s.companies['jp-kansai'];
    if (c && !c.crown) c.treasury -= 40_000;
    hit(s, 0.96, 'jp-kansai');
    news.push({ kind: 'market', railroad: 'jp-kansai', text: 'The fares between Nagoya and Osaka are at war again. The Kansai will take you there and back for one yen twenty, and throw in a boxed lunch. Its men and the government\'s stand on the same square at Nagoya with megaphones and pull at the same sleeves.' });
  }),
  at('jp-war-russia', 1904, 2, (s, news) => {
    s.market *= 0.94;
    s.creditCrunch = Math.max(s.creditCrunch, 2);
    news.push({ kind: 'event', text: 'The fleet attacks Port Arthur in the night of the eighth, and war with Russia is declared on the tenth. The army has a timetable ready for every railroad in the country. From the middle of the month there are fourteen troop trains a day each way on the Tokaido, all at one speed, and a passenger takes what is left.' });
  }),
  at('jp-schiff', 1904, 5, (s, news) => {
    s.creditCrunch = 0;
    s.market *= 1.02;
    news.push({ kind: 'finance', text: 'Takahashi of the Bank of Japan has found ten million pounds. London would take only half of it, at six percent. At a dinner he sat beside Mr. Jacob Schiff of New York, who had asked a great many questions, and who took the other half the next morning. Mr. Schiff does not care for what the Tsar does to Jews.' });
  }),
  at('jp-130th', 1904, 6, (s, news) => {
    hit(s, 0.95, 'jp-nankai', 'jp-kansai', 'jp-sanyo', 'jp-hankaku');
    s.creditCrunch = Math.max(s.creditCrunch, 2);
    news.push({ kind: 'market', text: 'The Hundred and Thirtieth Bank at Osaka cannot pay. The government cannot have a panic in the middle of a war, and puts in six million yen on condition that Mr. Yasuda takes the bank. Mr. Yasuda reads the books for a week, and says that he will need all of it.' });
  }),
  say('jp-electric-kobu', 1904, 8, 'The Kobu runs electric cars between Iidamachi and Nakano. No steam railroad in Japan has done it before. They go every ten minutes and nobody has to look up a time, which some people do not like.', 'building'),
  at('jp-port-arthur-falls', 1905, 1, (s, news) => {
    s.market *= 1.04;
    news.push({ kind: 'event', text: 'Port Arthur has surrendered. It took five months and cost nearly sixty thousand men, killed and wounded, some of them sent four times up the same hill. General Nogi has lost both his sons, and has asked leave to kill himself. The Emperor says not while he is alive.' });
  }),
  say('jp-mukden', 1905, 3, 'Half a million men have fought for three weeks around Mukden, the largest battle anyone knows of. Japan has won it, and has no more officers, no more shells and no more money. This last is not in the newspapers.'),
  at('jp-tsushima', 1905, 5, (s, news) => {
    s.market *= 1.05;
    news.push({ kind: 'event', text: 'The Tsar\'s fleet came eighteen thousand miles from the Baltic, and Admiral Togo has sunk it in two days off Tsushima. Three ships got through to Vladivostok. In London the Japanese loan has gone to a premium.' });
  }),
  say('jp-busan-ferry', 1905, 9, 'The Sanyo\'s new steamer, the Iki Maru, crosses from Shimonoseki to Busan in a night. The railroad from there to Seoul has been open since New Year. A ticket can be had at Shimbashi for places the clerk cannot spell.', 'building'),
  at('jp-hibiya', 1905, 9, (s, news) => {
    s.market *= 0.96;
    mood(s, -0.04, 'the Diet', 'Tokyo');
    news.push({ kind: 'politics', text: 'Peace is signed at Portsmouth in New Hampshire. Japan has Port Arthur, the Russian railroad up to Changchun, and half of an island. There is no indemnity. A crowd at Hibiya Park, which was told that it was winning, burns seven police boxes in ten, the Home Minister\'s house and fifteen streetcars. Tokyo is under martial law.' });
  }),
  say('jp-harriman', 1905, 10, 'Mr. Harriman of the Union Pacific has been to Tokyo with a plan for a railroad and steamer line round the world. Count Katsura signed a paper to share the South Manchuria line with him. Baron Komura came home from Portsmouth three days after he had sailed, read it, and had it torn up by cable.', 'control'),
  at('jp-purchase-drafted', 1905, 12, (s, news) => {
    hit(s, 1.05, 'jp-nippon', 'jp-sanyo', 'jp-kyushu', 'jp-kansai', 'jp-kobu', 'jp-hokuetsu', 'jp-sobu');
    news.push({ kind: 'politics', text: 'The cabinet has agreed in its last week to buy the railroads. The army ran a war over thirty-odd of them, with as many rule books, and has said that it will not do so again. Mr. Shibusawa is against it. The next cabinet is said to be for it, and the one after that.' });
  }),
  at('jp-kato', 1906, 3, (s, news) => {
    s.market *= 0.99;
    news.push({ kind: 'politics', text: 'Baron Kato has resigned as foreign minister sooner than put his name to the railroad purchase. He says that it takes private property, and will frighten London. He married a daughter of the Mitsubishi, which owns a good deal of the Kyushu, and the papers mention it.' });
  }),
  say('jp-special-express', 1906, 4, 'An express runs between Shimbashi and Kobe in thirteen hours and forty minutes, and the government asks extra for it. It is the first time anyone in Japan has been charged for being on a train for less time.', 'building'),
  at('jp-smr', 1906, 10, (s, news) => {
    s.market *= 1.05;
    news.push({ kind: 'market', text: 'Ninety-nine thousand shares of the South Manchuria Railway are offered to the public, and it asks for a hundred and six million. One man at Tokyo has applied for the whole issue. A ticket that may be worth a share changes hands outside the Exchange for more than the share.' });
  }),
  at('jp-crash-1907', 1907, 1, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    s.market *= 0.86;
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    hit(s, 0.95, 'jp-nankai', 'jp-tobu', 'jp-chugoku', 'jp-narita');
    news.push({ pop: 'panic', kind: 'market', text: 'It broke on the twenty-first. The shares of the Exchange itself stood at seven hundred and eighty, and by the end of the month a man could not sell them at half. Suzuki Kyugoro, who turned a hundred thousand yen into ten million in a year, and had gold coins put in the soup at his dinners, is turning it back.' });
  }),
  say('jp-ashio-riot', 1907, 2, 'The miners at Ashio have wrecked the company\'s offices, set fire to the manager\'s store and drunk what was in it. Three companies of soldiers put it down. It is the first time the army has been called to a strike.'),
  say('jp-imperial-railways', 1907, 4, 'A new office with its own seal takes charge of the government\'s railroads. It has engines of nearly a hundred and fifty kinds from the companies it has bought, and one idea, which is that they should all be the same.', 'building'),
  say('jp-end-1907', 1907, 12, 'The year ends with four thousand four hundred and fifty miles of the state\'s railroad in Japan and four hundred and fifty of everybody else\'s. The men who built the rest have been paid in bonds, and are looking about for something to put them in. There is electricity, there is the city, and there is Manchuria.', 'building'),
  // Electric light, Manchuria and the bill for the war.
  say('jp-brazil', 1908, 4, 'The Kasato Maru leaves Kobe for Brazil with seven hundred and eighty-one emigrants. They have been told that there is a tree there with gold growing on it. It is coffee.'),
  say('jp-railway-agency', 1908, 12, 'The state\'s railroads have an agency of their own under the prime minister. Baron Goto Shinpei comes back from Manchuria to run it. He was a doctor, then governed Taiwan, and wants every man in a uniform with a collar and every line rebuilt.', 'building'),
  at('jp-sugar', 1909, 4, (s, news) => {
    s.market *= 0.96;
    mood(s, -0.06, 'the Diet');
    news.push({ kind: 'market', text: 'Greater Japan Sugar has been paying a steady dividend out of nothing, and buying members of the Diet to keep up the tax on other people\'s sugar. Twenty-three members are arrested. The president, who had been a professor of agriculture and an elder of the church, will shoot himself in July.' });
  }),
  say('jp-ito-shot', 1909, 10, 'Prince Ito is shot dead on the railroad platform at Harbin, where he had got down from his train to be saluted. The man who did it is a Korean, An Jung-geun, who shouts hurrah for Korea in Russian and lets himself be taken. He has a list of fifteen reasons. The first is the murder of his queen.'),
  say('jp-yamanote', 1909, 12, 'The state runs electric cars from Karasumori round the west side of Tokyo to Ueno. It is the shape of a letter that nobody has finished. People are building houses beside it already.', 'building'),
  say('jp-conversion', 1910, 2, 'Prince Katsura will pay off the old five percent bonds with new ones at four. The bankers were told so over dinner. There has not been so much money about with so little to do since the war, and some of it will have to go into electric roads.', 'market'),
  say('jp-treason', 1910, 6, 'The police have found some powder and a tin can at a sawmill in Shinano, and in them a plot to kill the Emperor. They have arrested hundreds. Twelve will be hanged in January, including Kotoku the journalist, who had said that he was too busy, and nobody will be told what the evidence was.', 'politics'),
  at('jp-flood-1910', 1910, 8, (s, news) => {
    const mine = wreck(s, 0.05, 'jp-tokyo', 'jp-kuki', 'jp-kawagoe', 'jp-takasaki', 'jp-ashikaga', 'jp-chiba');
    news.push({ kind: 'event', text: `It has rained for a week and the Tone and the Arakawa have come down together. The east of Tokyo is under water to the eaves, and thirteen hundred people are dead in the Kanto.${mine.length ? ` The ${mine.join(' and the ')} ${mine.length > 1 ? 'have' : 'has'} track hanging in the air.` : ''} The government will dig the Arakawa a second river to go round.` });
  }),
  say('jp-korea-taken', 1910, 8, 'Korea is annexed on the twenty-ninth. The treaty was signed a week ago and kept back until the police had shut the newspapers. General Terauchi, who arranged it, is governor general. In Tokyo there are flags on the streetcars. In Seoul scholars and officials are killing themselves, and nobody is allowed to print how many.', 'politics'),
  at('jp-tariff-freedom', 1911, 2, (s, news) => {
    s.market *= 1.02;
    news.push({ kind: 'politics', text: 'A new treaty is signed at Washington, and Japan may set its own customs duties for the first time since 1858. It has taken nine foreign ministers and one leg. Rails from Pittsburgh will cost more, and rails from Yawata will cost what Yawata likes.' });
  }),
  say('jp-factory-act', 1911, 3, 'The Diet passes a Factory Act. Children under twelve may not work in a mill, and women may not work more than twelve hours a day. The spinners have been given until 1916 to get used to the idea, and fifteen years to stop working the girls at night.', 'politics'),
  say('jp-city-cars', 1911, 8, 'The city of Tokyo has bought its streetcars from the company for sixty-four million yen. The fare is to be one fare anywhere. On New Year\'s Eve the men will stop the cars over the division of the bonus, and win.', 'market'),
  say('jp-usui-electric', 1912, 5, 'Electric engines from Germany take over the rack railroad on the Usui Pass. There are twenty-six tunnels in seven miles. The enginemen used to lie on the floor with wet towels on their faces, and one of them has asked to have the last steam engine\'s whistle.', 'building'),
  say('jp-observation-car', 1912, 6, 'The special express runs through from Shimbashi to Shimonoseki in twenty-five hours, with a glass car at the tail, done up like a temple for the foreigners. From there it is a night to Busan. With good connections a man can be in London in a fortnight, and one or two have been.', 'building'),
  say('jp-meiji-dies', 1912, 7, 'The Emperor is dead, in the forty-fifth year of his reign. He came to Tokyo in a palanquin and there were no railroads. The funeral will go from Aoyama to Kyoto by train. On the evening it starts General Nogi, who asked his leave to die in 1905, will find that he now has it, and his wife will go with him.'),
  at('jp-taisho-crisis', 1913, 2, (s, news) => {
    s.market *= 0.97;
    mood(s, -0.06, 'the Diet', 'Tokyo');
    news.push({ kind: 'politics', text: 'The army would not lend the cabinet a minister of war, and so there was no cabinet. A crowd stands round the Diet and will not have Prince Katsura instead. Mr. Ozaki points at him and says that he makes the throne his rampart and the Emperor\'s words his bullets. The Prince goes white, and in three days he goes.' });
  }),
  at('jp-sakurajima', 1914, 1, (s, news) => {
    wreck(s, 0.06, 'jp-kagoshima');
    news.push({ kind: 'event', text: 'Sakurajima, across the bay from Kagoshima, blows out on both sides and is an island no longer. The weather station had been asked, and had said that nothing would happen. The villagers will put up a stone advising people not to trust in theory.' });
  }),
  say('jp-siemens', 1914, 2, 'The navy has been taking commissions, from Siemens on the wireless and from Vickers on a battleship. A clerk at Siemens sold the papers. There is a crowd round the Diet again.', 'politics'),
  at('jp-war-1914', 1914, 8, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 3);
    s.market *= 0.9;
    news.push({ kind: 'market', text: 'There is war in Europe, and on the twenty-third Japan declares it too, against Germany, for what Germany has in China. The Exchange falls because London is shut. Silk cannot be sold, there are no ships, and the Kitahama Bank at Osaka, which had its money in a tunnel, does not open. Marquis Inoue says that it is the help of Heaven. Nobody in Kabutocho can see how.' });
  }),
  say('jp-tokyo-station', 1914, 12, 'Tokyo Station opens in front of the palace, a thousand feet of red brick with a dome at each end. There is an electric car to Yokohama, and the generals and members of the Diet who were on the first one sat in it between stations for an hour. The Agency has apologized in the newspapers, and gone back to steam until May.', 'building'),
  at('jp-demands', 1915, 5, (s, news) => {
    mood(s, -0.03, 'the Diet');
    news.push({ kind: 'politics', text: 'China has been handed twenty-one demands, and an ultimatum, and has signed most of them. The South Manchuria Railway is to keep its lines for ninety-nine years where the Tsar had twenty-five. The Chinese will keep the day as one of national humiliation. The elder statesmen are angry too, about the manners.' });
  }),
  at('jp-war-boom', 1915, 12, (s, news) => {
    s.market *= 1.04;
    news.push({ kind: 'market', text: 'It turns out to be the help of Heaven. Europe wants shells, boots, beans and above all ships, and Asia wants everything that Europe has stopped sending. The Exchange has gone up every day for a month. There are people in Kabutocho with telephones in their rickshaws.' });
  }),
  say('jp-narikin', 1916, 11, 'A pawn that gets across the board is turned over and becomes gold, and there is a word for that at chess. Now it is a word for a kind of man. Mr. Uchida had one steamer when the war began and has sixteen, and pays sixty percent. Another held up a burning hundred yen note in a restaurant so that a girl could find her shoes.', 'market'),
  say('jp-gold-stopped', 1917, 9, 'America has forbidden gold to leave, and two days later so does Japan. The country is owed money by everyone, for the first time in its life, and cannot be paid.', 'market'),
  at('jp-typhoon-1917', 1917, 9, (s, news) => {
    wreck(s, 0.06, 'jp-tokyo', 'jp-yokohama', 'jp-chiba');
    news.push({ kind: 'event', text: 'A typhoon comes up Tokyo Bay on the last night of the month with a high tide under it. The sea is in Fukagawa up to the second floor, and more than a thousand people are drowned or missing.' });
  }),
  say('jp-tanna', 1918, 4, 'Work begins on a tunnel under the Tanna Basin, so that the Tokaido trains need not climb to Gotemba with an engine at each end. It is five miles long. The engineers have allowed seven years.', 'building'),
  at('jp-hara', 1918, 9, (s, news) => {
    mood(s, 0.08, 'the Diet');
    news.push({ kind: 'politics', text: 'The rice has brought down General Terauchi, and Hara Takashi of the Seiyukai is prime minister. He is the first who sits in the lower house and the first without a title, which he has refused several times. He is for schools, telephones, harbors and railroads, and there is a map of the last in his office with the election results on it.' });
  }),
  at('jp-influenza', 1918, 11, (s, news) => {
    s.economy = Math.max(0.74, s.economy - 0.03);
    s.market *= 0.93;
    news.push({ kind: 'event', text: 'The war in Europe is over, and iron and ships have lost half their price in a week. Nobody has had time to think about it. There is influenza in every town and the trains are being run by whoever can stand. Two hundred and fifty thousand people will have died of it by the spring.' });
  }),
  say('jp-korea-march', 1919, 3, 'On the first of the month thirty-three Koreans signed a declaration of independence in a restaurant in Seoul, telephoned the police and waited. A student read it aloud in the park. More than a million people have walked through the streets since, calling out one word. The troops have gone by train to where they walk. At a village called Jeamni they shut the men in the church and burned it. The papers here speak of riots.', 'politics'),
  say('jp-local-law', 1919, 8, 'The laws for private railroads and for light railways are made into one, for what are now called local railroads. A company may borrow twice what its shareholders have paid. It is an official opinion that there is no longer any other kind.', 'building'),
  at('jp-crash-1920', 1920, 3, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 7);
    s.market *= 0.72;
    if (s.cycle) Object.assign(s.cycle, { strain: 0.05, warned: -1 });
    hit(s, 0.92, 'jp-keihan', 'jp-hanshin', 'jp-minoo', 'jp-daiki', 'jp-keihin', 'jp-tobu', 'jp-nankai', 'jp-kobe-himeji');
    news.push({ pop: 'panic', kind: 'market', text: 'On Monday the fifteenth everything was for sale and there was nobody there. The Exchange has shut for two days, opened, and will shut for a month. Silk was at four thousand three hundred and sixty yen in January and will be eleven hundred in July. The Masuda bank at Osaka, which was the bank to the other banks, has stopped. The gold pawns are being turned over again, face down.' });
  }),
  say('jp-railway-ministry', 1920, 5, 'The Railway Agency is made a ministry. There are seven thousand miles of the state\'s line and the minister sits in the cabinet, where he can be got at.', 'building'),
  at('jp-dock-strike', 1921, 7, (s, news) => {
    mood(s, -0.03, 'Hyogo');
    news.push({ kind: 'event', text: 'Thirty thousand men are out at the Kawasaki and Mitsubishi yards at Kobe. They have marched through the town behind a Christian from the slums called Kagawa, who has told them not to hit anybody. The governor has sent for the army.' });
  }),
  at('jp-hara-killed', 1921, 11, (s, news) => {
    s.market *= 0.95;
    mood(s, -0.08, 'the Diet');
    news.push({ kind: 'politics', text: 'Hara Takashi is stabbed to death at the gate of Tokyo Station, on his way to a party meeting at Kyoto. The young man who did it is a switchman from Otsuka. He gives no reason that anyone can understand. The prime minister left very little money, and a letter to say that he wished to be buried without his rank.' });
  }),
  say('jp-washington', 1922, 2, 'At Washington the admirals have agreed to three Japanese battleships for every five of America\'s and five of England\'s. There are half-built hulls at Kobe and Nagasaki that will not be wanted. There is a good deal of steel plate about, cheap.', 'market'),
  at('jp-local-lines', 1922, 4, (s, news) => {
    mood(s, 0.04, 'the Diet');
    const won = s.japan?.gauge?.won !== undefined;
    news.push({ kind: 'politics', text: `A new construction law puts a hundred and forty-nine lines on the list, six thousand miles of them, with no word about when, or what they will cost, or who is to ride on them.${won ? ' They will be built when the wide gauge has been paid for. The members did not read that part aloud.' : ' There is one in nearly every district. The late Mr. Hara would have been pleased.'}` });
  }),
  say('jp-railway-jubilee', 1922, 10, 'It is fifty years since the first train from Shimbashi to Yokohama. The ministry has found one man who was on it. He is asked what he remembers, and says that he took off his clogs to get in, and they were still at Shimbashi when he got out.', 'building'),
  say('jp-einstein', 1922, 11, 'Professor Einstein lands at Kobe and has a crowd at every station up to Tokyo. He is asked to explain relativity on the platform at Nagoya. The Kaizo magazine is paying, and says that it is cheaper than a novel.'),
  say('jp-marunouchi', 1923, 2, 'The Marunouchi Building is finished across from Tokyo Station, on what was a field. It is eight stories high and an American firm put it up in two and a half years with a steam shovel. It has shops on the ground floor, and a rush hour.', 'building'),
  say('jp-kato-dies', 1923, 8, 'Admiral Kato, the prime minister, died on the twenty-fourth, and there is nobody in his place. The Diet is away. In Tokyo it has been hot and there is a wind getting up from the south. Tomorrow is Saturday, the first of September, when the schools go back, and at noon every house in the city will have a fire lit to cook the rice.', 'event'),
  say('jp-toranomon', 1923, 12, 'The Prince Regent was being driven to open the Diet when a young man at Toranomon put a walking stick through the crowd and fired it. It was a gun. The glass broke and a chamberlain was scratched. The boy is the son of a member of the Diet, who has resigned and shut himself in one room to die. The cabinet has gone too, and the chief of police, and the headmaster of the boy\'s primary school.', 'politics'),
  say('jp-loan-1924', 1924, 2, 'The city has to be built again, and the money must come from abroad. London and New York will lend five hundred and fifty million yen between them, at six and a half percent. Russia got the money to fight Japan for less. The newspapers call it the loan of national shame, and it is all taken by lunchtime.', 'market'),
  at('jp-exclusion', 1924, 5, (s, news) => {
    mood(s, -0.02, 'the Diet');
    news.push({ kind: 'politics', text: 'America has passed a law that no Japanese may come to live there. The ambassador had written that it would have grave consequences, and the Senate voted on the word. A man has killed himself beside the American embassy with a letter in his sleeve. Dance halls are being raided and the pictures of Mary Pickford are coming down.' });
  }),
  say('jp-koshien', 1924, 8, 'The middle schools play their summer baseball in the Hanshin\'s new ground at Koshien. It is said to be the biggest in the East and that it will never be filled. It is full on the fourth day. The Hanshin runs a car every two minutes, and the shirts of the people in the best stand are so white that they are called the Alps.', 'building'),
  say('jp-radio', 1925, 3, 'A voice from a school at Shibaura has said that this is JOAK, the Tokyo Broadcasting Station. It then read out the prices of the Exchange. There are three and a half thousand sets with licenses and nobody knows how many without. The brokers in Osaka used to have nine minutes\' start of people like you.', 'market'),
  say('jp-suffrage', 1925, 4, 'Every man over twenty-five is to have a vote, whatever he pays in tax, and there will be twelve million voters where there were three. The same Diet, in the same month, has made it a crime with ten years in prison to belong to a society that is against private property. A member asked if the two went together. He was told that they did.', 'politics'),
  say('jp-couplers', 1925, 7, 'On the seventeenth no freight moved in Honshu. Ten thousand men stood beside the cars with jacks and hammers, took off the hooks and links, and hung American couplers in their place, forty thousand cars before dark. Kyushu does it on the twentieth. Two or three men a day had been crushed between the buffers. The new parts had been carried about under the cars for months.', 'building'),
  say('jp-loop', 1925, 11, 'The last piece of the line through the middle of Tokyo is open, from Kanda to Ueno, and the green cars of the Yamanote line now go round and round. It takes an hour and five minutes and there is no end to it. A student has been found asleep on his fourth time past Shinjuku.', 'building'),
  say('jp-tokaido-wires', 1925, 12, 'The state has put wires over the Tokaido as far as Odawara. It bought its engines from England, America, Germany and Switzerland, to see which was best. They break down in four languages, and a steam engine goes with every train in case.', 'building'),
  at('jp-sanyo-wreck', 1926, 9, (s, news) => {
    mood(s, -0.02, 'the Diet');
    news.push({ kind: 'event', text: 'The special express was coming up from Shimonoseki in the dark when it met a bank near Hiroshima that the rain had washed from under the rails. Thirty-four people are dead. The cars were wood and went into each other like drawers. The ministry says that from now on it will build them of steel, and has ordered the first.' });
  }),
  say('jp-taisho-dies', 1926, 12, 'The Emperor died at Hayama early on Christmas morning. He had not been seen in public for years. The Prince Regent has the throne, and is twenty-five. The new era was going to be called Kobun until a newspaper printed it. It is to be called Showa, which is enlightened peace, and its first year is six days long.'),
  say('jp-subway', 1927, 12, 'Mr. Hayakawa has been to look at the subway in London, and has counted the people at Ueno crossing with beans in his pockets. Today his own runs from Asakusa to Ueno, a mile and a half, the first in the East. There was a line three hundred yards long to get down to it. The ride takes five minutes. People are coming up at the other end and getting in line again.', 'building'),
  say('jp-three-fifteen', 1928, 3, 'The votes of every man were counted in February, and eight members of the labor parties are in the Diet. On the fifteenth of March, before it was light, the police took sixteen hundred people out of their beds as Communists. What was done to them at Otaru has been written down by a bank clerk called Kobayashi, and his bank is not pleased.', 'politics'),
  at('jp-zhang', 1928, 6, (s, news) => {
    s.market *= 0.98;
    news.push({ kind: 'politics', text: 'Marshal Zhang Zuolin, who ruled Manchuria and had taken Japan\'s money, was going home to Mukden in his private train. At the place where the South Manchuria\'s bridge crosses over the Peking line, the bridge came down on him. The army says that it was Chinese from the south, and shows two dead ones. The colonel who laid the charge has been moved to another post. The prime minister promised the Emperor to look into it, and the generals have told him not to.' });
  }),
  say('jp-enthronement', 1928, 11, 'The Emperor is enthroned at Kyoto. Every railroad within fifty miles has been hurried to be ready for it, and the Shin-Keihan and the Nara Electric were still painting the stations as the guests came in. The palace was moved down in one train, with the mirror in a carriage of its own and the engine crew purified.', 'building'),
  say('jp-hankyu-store', 1929, 4, 'Mr. Kobayashi\'s store at Umeda is open on eight floors over the trains. There is nobody there who has ever worked in a store, which he thinks is an advantage. A plate of curry on the top floor is twenty sen, with coffee. People who can only afford the rice are asked to come in too, and there is sauce on the table.', 'building'),
  at('jp-tanaka-falls', 1929, 7, (s, news) => {
    mood(s, -0.04, 'the Diet');
    news.push({ kind: 'politics', text: 'The Emperor asked General Tanaka what had become of the officers who killed the Marshal, and was told something else than last time. He said that he did not wish to hear the General speak again. The General wept in the corridor and resigned. Mr. Hamaguchi of the Minseito is prime minister. He has a face like a lion and means to save money.' });
  }),
  at('jp-ogawa', 1929, 9, (s, news) => {
    mood(s, -0.06, 'the Diet');
    s.notoriety = Math.min(100, s.notoriety + 1);
    hit(s, 0.93, 'jp-ise-electric');
    news.push({ kind: 'politics', text: 'Mr. Ogawa, who was minister of railways until July, is in jail. He is said to have had two million yen from small companies that wanted licenses. The president of the Ise Electric is asked what he got for his. It turns out that a license came more quickly to those who were grateful for it.' });
  }),
  say('jp-fuji-sakura', 1929, 9, 'The ministry asked the public to name its two best trains, and had five and a half thousand answers. The first and second class express is the Fuji and the third class one is the Sakura. There is a round board with the name on it at the tail. Boys stand on the bridges to see it go away.', 'building'),
  at('jp-wall-street', 1929, 11, (s, news) => {
    s.market *= 0.94;
    news.push({ kind: 'market', text: 'The New York market has fallen by half in a month. In Kabutocho it is felt that this will do the Americans good, and make it cheaper to buy cotton. Nobody has yet asked who is going to buy the silk stockings.' });
  }),
  say('jp-kanebo', 1930, 4, 'The Kanegafuchi mills have cut wages by a quarter, and thirty thousand people are out. It was the kindest company in Japan and had said so for thirty years. There was a nursery, a school and a magazine. The girls have come out behind a brass band, and the president has been hurt by it very much.', 'market'),
  at('jp-london-naval', 1930, 4, (s, news) => {
    mood(s, -0.02, 'the Diet');
    news.push({ kind: 'politics', text: 'At London the admirals wanted seventy percent of what America has in ships, and have been given sixty-nine and three quarters percent. The government has signed it to save money. The navy says that the Emperor\'s right of command has been trodden on. The Seiyukai agrees with the navy, which it has not done before.' });
  }),
  say('jp-tsubame', 1930, 10, 'The Tsubame leaves Tokyo at nine and is at Osaka at twenty past five, two hours and a half sooner than any train has done it. It carries its own water in a car behind the engine, so as not to stop, and the men who change over in the night have learned to climb over the tender while it is moving. The helper that pushes it over the hill at Gotemba lets go without stopping. There were people at every crossing.', 'building'),
  at('jp-rich-harvest', 1930, 10, (s, news) => {
    s.economy = Math.max(0.6, s.economy - 0.03);
    news.push({ kind: 'market', text: 'It is the best rice harvest that anyone can remember, and in one week the price has gone down by a third. A measure of it is worth less than it cost to grow. Silk is at a third of what it was. A farmer needs a year\'s cocoons to pay for the fertilizer. Cabbages are fifty for one package of Shikishima cigarettes.' });
  }),
  say('jp-chimney-man', 1930, 11, 'There is a strike at a spinning mill at Kawasaki, and a man called Tanabe has climbed the chimney with a red flag and sat down on top. He was there for a hundred and thirty hours. The Emperor was to go by on the train, and it would not do for him to be looked down on. The company settled that afternoon. Ten thousand people came to watch, and there were stalls.'),
  at('jp-hamaguchi-shot', 1930, 11, (s, news) => {
    s.market *= 0.97;
    mood(s, -0.05, 'the Diet');
    news.push({ kind: 'politics', text: 'Mr. Hamaguchi was walking along the platform at Tokyo Station to the nine o\'clock Tsubame when a young man from a patriotic society shot him. It is a few yards from where Mr. Hara was stabbed. He said that it was a man\'s proper end. He is alive, and the Seiyukai is calling every day for him to come to the Diet and answer questions.' });
  }),
  say('jp-motor-law', 1931, 4, 'A law is passed for buses and trucks. From some day to be named, whoever has a line along a highway must have a license, and there is to be one of them and not nine. The ministry will decide who. People who were thinking of selling their buses have stopped, and people who were not thinking of buses have begun.', 'building'),
  say('jp-pay-cut', 1931, 6, 'The government cuts the pay of its officials by a tenth. The judges will not have it, and the railwaymen threaten to send in thirty thousand letters of resignation on the same day. In Iwate and Aomori the harvest is going to fail. The village offices there have put up notices that anyone who means to sell a daughter should first come in and talk about it.'),
  say('jp-hamaguchi-dies', 1931, 8, 'Mr. Hamaguchi has died of the shot. He went to the Diet in March, because the Seiyukai would not take his word that he was ill, and stood there in slippers. Mr. Wakatsuki is prime minister, for the second time, and says that he is a man of straw. The army has not been asking him things.', 'politics'),
  at('jp-england-off', 1931, 9, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 4);
    s.market *= 0.92;
    news.push({ kind: 'market', text: 'On the twenty-first England went off gold. It was England that the whole thing had been copied from. Japan says that it will stay. The Mitsui and the others have begun to buy dollars, a hundred million in a few days, in case it does not. Mr. Inoue goes on selling them. He has the key to the cellar and can hear it emptying.' });
  }),
  say('jp-mukden-1931', 1931, 9, 'At twenty past ten on the night of the eighteenth somebody blew out a yard of the South Manchuria Railway, a little north of Mukden. The express from Changchun went over the place some minutes later, and leaned, and was on time. The army says that it was the Chinese. It had two heavy guns ready in a shed, and by morning it had the city. The cabinet has told it to go no further. Nobody in Tokyo has said how that is to be done.', 'politics'),
  at('jp-gold-off', 1931, 12, (s, news) => {
    s.creditCrunch = 0;
    s.market *= 1.12;
    mood(s, 0.05, 'the Diet');
    news.push({ kind: 'market', text: 'The Minseito has gone, and old Mr. Inukai of the Seiyukai has the government. At nine that night, before he had his coat off, Mr. Takahashi stopped the gold again. He is seventy-seven and has done this before. The yen is falling like a stone. Whoever bought dollars has doubled his money, and it is mostly the Mitsui. Young men in the country have been cutting their names out of the newspaper.' });
  }),
  at('jp-dan-shot', 1932, 3, (s, news) => {
    s.market *= 0.96;
    s.notoriety = Math.min(100, s.notoriety + 2);
    news.push({ kind: 'event', text: 'Mr. Inoue, who had the gold, was shot dead in February outside a primary school. On the fifth of March Baron Dan, who runs the Mitsui, was shot at the side door of the Mitsui Bank. The two young men are from a village by the sea, where a priest had told each of them to kill one man. There were twenty names on the list. The other eighteen have put steel in the backs of their motor cars.' });
  }),
  say('jp-manchukuo', 1932, 3, 'On the first of March there is a new country in Manchuria, with a flag of five colors. The last Emperor of China has been found in Tientsin and put at the head of it. He may see nobody whom the army has not seen first. Thirty million people live there and were not asked. The League of Nations is sending five gentlemen to look at the piece of track.', 'politics'),
  at('jp-may-fifteen', 1932, 5, (s, news) => {
    s.market *= 0.93;
    mood(s, -0.12, 'the Diet');
    news.push({ kind: 'politics', text: 'On Sunday the fifteenth young officers of the navy, in uniform, walked into the prime minister\'s house. Mr. Inukai said that they should sit down and talk about it. They said that talk was no use, and shot him. It is the end of prime ministers who come from a party. An admiral has the government. A hundred thousand people have written to the court to ask that the officers be let off lightly, and some have sent it their little fingers in a jar.' });
  }),
  say('jp-sanriku-wave', 1933, 3, 'At half past two in the morning of the third there was an earthquake off the coast of Iwate, and people went back to bed because it was snowing. Half an hour later the sea came in ninety feet high. Three thousand are dead or not found. It is the same coast as in 1896, when it was a feast day and warm. The stones that were put up then to say how far the water came were a little way above the houses.'),
  at('jp-league', 1933, 3, (s, news) => {
    s.market *= 0.98;
    news.push({ kind: 'politics', text: 'The five gentlemen reported that the army had not been defending itself. At Geneva forty-two countries agreed with them, one did not, and Mr. Matsuoka of the Japanese delegation walked out of the hall with a cigar in his hand. He thought that he had failed, and stayed a while in America so as not to go home. There were thousands at the pier at Yokohama to cheer.' });
  }),
  say('jp-thanks', 1934, 1, 'The Mitsui give thirty million yen to the public, for people in need and for hospitals. They have taken their sons off the boards and are selling shares to strangers. The others are doing the same. It is called a change of heart, and there is a policeman at the door while it is going on.', 'market'),
  say('jp-hachiko', 1934, 4, 'A bronze statue of a dog has been unveiled at Shibuya, where the Toyoko\'s cars come in. The dog was there. He belonged to a professor who died in 1925, and has come to the wicket every evening since to meet his train. The station staff used to kick him. Then the Asahi wrote about it, and now they bring him biscuits.', 'building'),
  at('jp-muroto', 1934, 9, (s, news) => {
    s.economy = Math.max(0.7, s.economy - 0.015);
    const mine = wreck(s, 0.1, 'jp-osaka', 'jp-sakai', 'jp-kobe', 'jp-wakayama');
    hit(s, 0.95, 'jp-nankai', 'jp-hanwa', 'jp-hanshin', 'jp-keihan');
    news.push({ kind: 'event', text: `The worst storm that has ever been measured came up over Osaka at eight in the morning of the twenty-first, as the schools were going in. Three thousand people are dead. A quarter of them were children, in wooden schoolhouses. An express was blown off the bridge at Seta onto its side.${mine.length ? ` There are poles and roofs across ${mine.join(' and ')}, and a fishing boat.` : ''}` });
  }),
  say('jp-asia', 1934, 11, 'The South Manchuria has a train called the Asia, from Dalian to the new capital, four hundred and thirty-five miles in eight and a half hours. The engine is blue and has the shape of a bullet. The cars are cooled in summer and nobody can open a window. It was all drawn and built by Japanese, and is faster than anything that runs in Japan. Some of the waitresses are Russian. At each station there are soldiers facing outward.', 'building'),
  say('jp-tanna-open', 1934, 12, 'The Tanna tunnel is open, five miles through the hill behind Atami, and the Tokaido need not climb to Gotemba any more. It was to take seven years and took sixteen. They met boiling mud, a river, and in 1930 an earthquake that moved the two ends of it eight feet apart while they were digging. Sixty-seven men died. The farmers on top have lost their springs, and are to be paid for them.', 'building'),
  say('jp-chinese-eastern', 1935, 3, 'Russia has sold its railroad across Manchuria, eleven hundred miles of it, to the new country there, for a hundred and forty million yen. A third is in money and paper, and the rest in rice, cement and ships. Moscow would sooner be paid for it than have it taken. The South Manchuria will run it. The rails were five feet apart. At the end of August two thousand men moved one of them over, on a hundred and fifty miles of the line south of Harbin, between five in the morning and eight. They had been given garlic for it.', 'building'),
  at('jp-feb-26', 1936, 2, (s, news) => {
    s.creditCrunch = Math.max(s.creditCrunch, 2);
    s.market *= 0.86;
    mood(s, -0.12, 'the Diet');
    news.push({ kind: 'politics', text: 'Before it was light on the twenty-sixth, in deep snow, fourteen hundred soldiers left their barracks and killed Mr. Takahashi in his bed, Viscount Saito, and a general who was in favor of the wrong ones. They got the prime minister\'s brother-in-law by mistake for him. For three days they held the middle of Tokyo. The Emperor said that he would go and put them down himself. A balloon told them that their fathers and mothers were weeping, and they went home. The army has been severe with them, and it will not be necessary for it to do such things again.' });
  }),
  at('jp-marco-polo', 1937, 7, (s, news) => {
    s.market *= 0.93;
    news.push({ kind: 'politics', text: 'On the night of the seventh some soldiers were at exercise by a bridge outside Peking with a name out of Marco Polo. There were shots, and one man did not answer the roll. He had gone behind a bush. By the end of the month the army had Peking, and three divisions were going to the ports in your sort of train. Prince Konoe, the prime minister, hopes that it will all be settled on the spot. It is not to be called a war. It is an incident.' });
  }),
  say('jp-nanjing', 1937, 12, 'There are lanterns in every street, because Nanjing has been taken. The papers print a photograph of a general on a horse. They do not print what comes after it. For six weeks the soldiers have killed prisoners by the thousand at the river, and men, women and children in the houses, and raped women in every quarter of the city. The judges who try it after the war will put the dead at more than two hundred thousand. The foreigners who are there have written it all down. People here will not be told until the winter after the war is over.'),
  at('jp-mobilization', 1938, 4, (s, news) => {
    mood(s, -0.05, 'the Diet');
    news.push({ kind: 'politics', text: 'The Diet has passed a law by which the government may order any person to do anything with any thing, at any price it likes, without asking the Diet. A member who wished to know what was in it was told by a colonel to shut up. In the same week there is a law to put the railroads and the buses in order. The minister may tell two companies to be one. It takes effect in August.' });
  }),
  say('jp-charcoal', 1938, 5, 'Gasoline is by ticket. The buses have an iron stove on the back that burns charcoal, or wood, and the engine runs on the smoke. On a hill the passengers get down and push. The railroads have not said anything, and are trying to look sorry.', 'building'),
  say('jp-olympics', 1938, 7, 'The Olympic Games of 1940 were to be at Tokyo. They have been given back. There is no steel for the stands. The hotels at Hakone had bought a great many forks.'),
  at('jp-power-state', 1939, 4, (s, news) => {
    s.market *= 0.98;
    hit(s, 0.97, 'jp-keihan', 'jp-daiki', 'jp-hyogo', 'jp-ina-electric', 'jp-kyushu-electric');
    news.push({ kind: 'politics', text: 'All the large power stations and the wires between them belong to one company from the first of April, and the state is the one who gives it orders. The light companies have shares in it for what they gave up. Mr. Matsunaga told a public meeting what he thought of officials. He has had to apologize in the newspapers, and has gone to live in the country and make tea.' });
  }),
  say('jp-price-freeze', 1939, 9, 'There is war in Europe, and everyone remembers what that was worth the last time. So on the eighteenth the government has stopped every price where it stood that day, and rents, and wages. Your fares are in it. What you buy is in it also, and has disappeared from the shops.', 'market'),
  at('jp-nishinari', 1940, 1, (s, news) => {
    mood(s, -0.02, 'Osaka');
    news.push({ kind: 'event', text: 'A gasoline car with three hundred people in it, going to the factories by the harbor at Osaka before seven in the morning, was turned over at a switch at Ajikawaguchi on the twenty-ninth, and burned. A hundred and eighty-nine are dead. A man in the signal box had moved the switch while it was still passing. It was made to carry half as many, and it was late. All the trains are late.' });
  }),
  say('jp-bullet-train', 1940, 3, 'The Diet has voted five hundred and fifty million yen for a railroad on the wide gauge from Tokyo to Shimonoseki in nine hours, with a tunnel under the sea to Korea to follow, and through cars to Peking. The papers call it the bullet train. There is a man at the ministry called Shima, whose father was for the wide gauge under Baron Goto. They will begin with the tunnels. Whoever will not sell his field for it is to be visited by the army.', 'building'),
  at('jp-luxury', 1940, 7, (s, news) => {
    s.economy = Math.max(0.7, s.economy - 0.01);
    news.push({ kind: 'market', text: 'From the seventh nobody may make or sell anything that is a luxury. That is rings, silk with gold in it, strawberries out of season, and melons of the first class. There are fifteen hundred boards in the streets of Tokyo to say that luxury is the enemy. Somebody has been round at night with a brush and added one character, which makes it say that luxury is lovely. Mr. Kobayashi of the Hankyu is minister of commerce this month, and has his theater to think of.' });
  }),
  at('jp-parties-end', 1940, 10, (s, news) => {
    mood(s, -0.08, 'the Diet');
    news.push({ kind: 'politics', text: 'The Seiyukai and the Minseito have dissolved themselves this summer, each trying to be first. Everybody is now in the Imperial Rule Assistance Association. Nobody is able to say what it is for. Below it are the associations of the ward, and below them ten households in a ring, which pass a board from door to door with the day\'s orders. Tokyo has a treaty with Berlin and Rome.' });
  }),
  say('jp-rice-ration', 1941, 4, 'Rice is by the book in the six large cities, eleven ounces a day for a grown person. It is a good deal less than people are used to. On Sundays every train out of Ueno is full of women with empty rucksacks, and every train back is full of women with potatoes. It is against the law. The conductors have wives too.', 'market'),
  at('jp-oil-stop', 1941, 8, (s, news) => {
    s.market *= 0.9;
    news.push({ kind: 'market', text: 'The army has gone into the south of Indochina. President Roosevelt has shut up every yen that Japan has in America, and from the first of August he sells it no oil. Four barrels in five came from there. The navy has two years of it in tanks and burns four hundred tons an hour. In Kabutocho there was nobody to buy, until a company that the government founded for it came in and bought everything.' });
  }),
  at('jp-pearl-harbor', 1941, 12, (s, news) => {
    s.market *= 1.06;
    mood(s, 0.04, 'the Diet');
    news.push({ pop: 'pacificWar', kind: 'event', text: 'At seven in the morning of the eighth the wireless said that the army and navy were in a state of war with the British and American forces in the western Pacific. People stopped where they were on the platforms to hear it again. By night it was known that the fleet had been to Hawaii. Strangers bowed to one another. Some old men who have been in business with Americans for forty years went home without saying anything, and locked the door.' });
  }),
  say('jp-doolittle', 1942, 4, 'About noon on the eighteenth some airplanes came over Tokyo very low with a white star on them. People waved. Ninety are dead, and a boy in a schoolyard. The army says that nine were shot down. Nobody has seen one of them.'),
  say('jp-midway', 1942, 6, 'The navy has won another victory, near an island called Midway, and has lost one carrier. The wireless played the march. It has lost four. The men who were picked up are being kept on an island of their own in the Inland Sea, and their letters have not gone.'),
  say('jp-kanmon', 1942, 11, 'The tunnel under the strait is open to passengers, and the Fuji runs from Tokyo to Nagasaki without anyone getting out. It is two miles and a quarter and was the first in the world to go under the sea in a steel ring. On the other side the clocks are the same. The freight has been going since July. The coal of Kyushu comes to Osaka by it now, because the ships that used to bring it are on the bottom.', 'building'),
  say('jp-guadalcanal', 1943, 2, 'The army says that it has finished what it had to do on an island called Guadalcanal, and has advanced in another direction. Thirty-one thousand men went there, and ten thousand have come off it. Most of the others were not shot. There was nothing to eat.'),
  say('jp-one-exchange', 1943, 6, 'The eleven Exchanges are joined into one, which belongs to the state. Prices may still go up and down, within reason. The hand claps that finished each bargain have been replaced with a form.', 'market'),
  say('jp-women-crews', 1943, 9, 'From today no man under forty may be a conductor, a ticket clerk, a telephonist or a barber. The girls who take the tickets are seventeen, and there will be a hundred thousand of them on the state\'s lines before it is over. At Hiroshima the streetcar company has a school for them, and they drive.', 'building'),
  at('jp-konron-maru', 1943, 10, (s, news) => {
    s.market *= 0.98;
    news.push({ kind: 'event', text: 'The night boat for Busan, the Konron Maru, was torpedoed on the fifth and went down in a few minutes. Five hundred and eighty-three people were lost, and seventy-two were picked up. From now on the boats go by day. On the twenty-first the students of seventy-seven colleges marched past in the rain at the baseball ground in Tokyo with rifles on their shoulders. They will not finish their courses.' });
  }),
  say('jp-rails-up', 1944, 1, 'There is no iron. The ministry has a list of railroads that are not needed and urgent, and gangs are taking up the rails. The second track over Gotemba has gone, and the lines to the hot springs, and the cable cars, all but those that have a temple at the top that prays for the war. The bells of the temples have gone too, and the bronze dog at Shibuya is on the list.', 'building'),
  say('jp-no-dining', 1944, 4, 'The dining cars, the sleeping cars and the first class are taken off from the first of April. Whoever wants to go more than sixty miles must have a paper from the police to say why. The seats are coming out of the electric cars so that more can stand. A notice in each says that an uncomfortable journey is a contribution.', 'building'),
  at('jp-saipan', 1944, 7, (s, news) => {
    s.market *= 0.95;
    mood(s, -0.04, 'the Diet');
    news.push({ kind: 'politics', text: 'Saipan is lost. Nearly all of the thirty thousand soldiers are dead, and ten thousand of the Japanese who grew sugar there. General Tojo has had to resign. It is less than fifteen hundred miles from Tokyo, and the Americans are building a very long runway. The schools in the cities are to send away the children from the third grade up. In August four hundred thousand of them go, by train, with a label, a pair of chopsticks and a doll.' });
  }),
  say('jp-b29', 1944, 11, 'On the twenty-fourth about a hundred silver airplanes came to Tokyo from the direction of Fuji, six miles up. They were after the engine works at Musashino, beside the railroad. They mostly missed. The army\'s guns do not reach. People stood in the street and said that they were beautiful.'),
  at('jp-tonankai', 1944, 12, (s, news) => {
    wreck(s, 0.08, 'jp-nagoya', 'jp-tsu', 'jp-toyohashi', 'jp-hamamatsu');
    news.push({ kind: 'event', text: 'There was an earthquake on the seventh off the coast of Kii, as large as that of 1923. The paper gives it four lines at the bottom of page three, and says that there was slight damage. Twelve hundred people are dead. Many of them were schoolboys and girls in the airplane factories at Nagoya and Handa, where the walls between the shops had been taken out. The Americans have it on their front pages. It was on every instrument in the world.' });
  }),
  say('jp-okinawa', 1945, 6, 'The fighting on Okinawa is over. It took eighty-two days. A quarter of the people who lived there are dead, more than ninety thousand of them, besides the soldiers of both sides. Some were given hand grenades by the army and told what to do with them. There was one railroad, on the light gauge, thirty miles of it. It carried sugar, and then schoolgirls, and then the wounded, and nothing of it is left.'),
  say('jp-ferries', 1945, 7, 'American carriers were off Aomori on the fourteenth and fifteenth, and in one day eight of the twelve train ferries to Hokkaido were sunk. The coal of Hokkaido came by them. Mines have been dropped by parachute in every harbor from Niigata to Shimonoseki, and nobody can get out. The boats to Korea have stopped. The railroads are all that is left, and nearly everything is on them.', 'building'),
];
