import { JAPAN } from './era';
import { federal } from './federal';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Twenty-six years of Japanese history as a railroad man read of it, from the
// month Count Matsukata was given the treasury to the year the state took over
// the main lines, with the law of 1892, two wars and three panics between. The
// lines open and the companies are founded on their own calendar
// (scenarios/japaneseCalendar.ts), the deflation and the booms are told in
// japan.ts, and the Diet is opened there. The armies move in germanWars.ts, and
// the act of 1906 is in japanPurchase.ts. This is the world around them.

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
];
