import type { HelpEntry, HelpTopic } from './help';

// The notes behind the question marks in a game of Japan: what the thing was
// there in the first years of its private railroads. Where the game works
// differently here, the note on the game is replaced as well.

export const JAPANESE_HELP: Partial<Record<HelpTopic, Partial<HelpEntry>>> = {
  shares: { history: 'A Japanese share was paid for in installments, and a man could deal in it with a tenth paid down. The Nippon Railway sold its first shares in 1881 to lords, bankers and whole prefectures of silk growers, on the government\'s promise of eight percent.' },
  margin: { history: 'The Tokyo Exchange opened in Kabutocho in 1878, and most of its trade was for delivery in one, two or three months. Few of the buyers meant to take the shares, and few of the sellers had them.' },
  notoriety: { history: 'A newspaper could be suspended for a week or for good at the word of the Home Minister. The papers kept a spare editor whose work was to go to jail.' },
  gazette: { history: 'The Tokyo Daily News began in 1872 and Fukuzawa Yukichi\'s Current Affairs ten years later. The small papers sold scandal and serial stories, and outsold them both.' },
  bonds: { history: 'Railroad bonds came late to Japan. The Commercial Code of 1890 set out the rules for them, and until then a company that wanted money called up its shares or went to its bank.' },
  newTrack: { history: 'The first line ran from Shimbashi to Yokohama in October 1872, part of it on a bank built in the sea because the army would not give up the shore. The Emperor rode in the first train. By 1880 Japanese engineers had taken a line through the Osaka hill without a foreigner on the works.' },
  construction: { history: 'Contractors such as Kajima, Okura and Fujita brought gangs from the country, often men whose farms had gone in the bad years. Convicts cut the roads and dug the coal of Hokkaido until 1894, and died there in hundreds.' },
  improve: { history: 'Rails came from England and later Germany, bridges from England and America. The first Japanese steelworks to roll a rail opened at Yawata in 1901.' },
  gauge: { history: 'Three feet six was chosen in 1870 on the advice of an English engineer, for a poor country with many hills. Okuma Shigenobu admitted later that he had not known what a gauge was, and called it the mistake of his life.' },
  works: { history: 'The Railway Bureau\'s shops at Shimbashi and Kobe began by putting English engines together. In 1893 Kobe built one of its own, under Richard Trevithick, grandson of the man who built the first.' },
  infrastructure: { history: 'Shimbashi station was drawn by an American, R. P. Bridgens, in stone and brick. In the country a station was a wooden house with a tiled roof, a stove, and a master in white gloves.' },
  charter: {
    title: 'A new railroad',
    game: 'Found a company of your own, sell its shares and bonds, and build from nothing. The governor of every prefecture the line enters must send your license up to Tokyo. The Railway Bureau runs its own trains between Tokyo and Kobe and seldom lets anyone run beside them. Your notoriety and your lobbyist\'s work help decide the rest.',
    history: 'The Private Railroad Regulations of May 1887 gave a company twenty-five years before the state might buy it. By the end of the boom some fifty companies had asked for a license. A dozen built a line.',
  },
  shell: { history: 'Okura Kihachiro, Fujita Denzaburo and Shibusawa Eiichi put their names to the Nippon Civil Engineering Company in 1887, with two million yen. It built the harbor works, the barracks and a good many railroads, and was wound up in 1892.' },
  press: { history: 'Every faction had its paper. The government paid some of them quietly, and the Mitsubishi was believed to pay others.' },
  merger: { history: 'The big companies grew by taking in their neighbors. The Kyushu took the coal lines, the Nippon the Mito and the Kansai everything it met.' },
  ownership: { history: 'The lords put their pension bonds into the Fifteenth Bank, and the bank put them into the Nippon Railway. The Mitsubishi held the Sanyo and the Kyushu, and the Mitsui came in behind it.' },
  annualMeeting: { history: 'Large holders often had fewer votes a share than small ones. Meetings were quiet until the 1890s, when gentlemen with one share and a loud voice learned what a president would pay for silence.' },
  labor: { history: 'Station men were often former samurai, and the public complained that they behaved like it. An engine driver was a great man in any town. No union lasted until 1898, when the drivers of the Nippon Railway struck and won.' },
  officers: { history: 'Foreign engineers built the first lines and were sent home one by one as their pupils came up. The last English drivers left the Tokyo line in the 1880s.' },
  board: { history: 'A company had its president, a few directors and an auditor, and usually an official of the Railway Bureau who came to lunch and wrote everything down.' },
  loans: { history: 'The national banks lent on shares, and at the end of the 1880s on almost nothing else. When the calls came in the first weeks of 1890 they all wanted their money together.' },
  running: { history: 'Third class was where the money was. A country party went once in a lifetime to Ise or to the Zenkoji temple, and the railroads learned to run trains for the festivals.' },
  shortSelling: { history: 'The Exchange took its habits from the rice market at Dojima in Osaka, where men had sold rice they did not have since 1730, with the Shogun\'s leave.' },
  expenses: { history: 'Coal was cheap in Kyushu and Hokkaido, and wages were low everywhere. The costly things were the ones that came by ship.' },
  capital: { history: 'A company\'s capital on paper might be ten times what its holders had paid. The rest was called for as the work went on, if they still had it.' },
  pools: { history: 'Ships taught Japan about rate wars. The Mitsubishi and the Kyodo raced each other down the coast from 1883 to 1885, at fares below the cost of the coal, until the government made them one company.' },
  crown: {
    title: 'The government\'s help',
    game: 'The government will help a main line of yours of thirty miles or more, open or licensed, if the Cabinet or the Diet is friendly to you. Up to 1885 it promises a dividend for ten years. From 1887 it pays so much for each mile you open. In between, and after the construction law of 1892, it gives nothing.',
    points: ['A promised dividend is made up from the treasury in Tokyo when the road earns less', 'Money by the mile is paid as each mile opens', 'A road can have one or the other, once'],
    history: 'The Nippon Railway was promised eight percent on its shares and had its line surveyed and built by the government. The Sanyo and the Kyushu got two thousand yen a mile. In June 1892 a new law kept the trunk lines for the state, and the help ended with it.',
  },
  staff: {
    title: 'The army\'s timetable',
    game: 'When a war is looked for, the General Staff in Tokyo grades the lines its divisions will take to the ships, from A, ready, to D, which will jam. Second track and good order raise a grade, and the state pays a quarter of the cost of second track on the miles it needs. When the war comes the troop trains run first and pay half fare, and ordinary trains have what is left, for about six months against China and a year against Russia.',
    points: ['A road that is on time makes you friends in the Diet and raises your standing', 'A road that jams is paid half of that, and is remembered', 'Putting the army first helps a poor line through. Keeping trade moving earns more and risks a jam'],
    history: 'In 1894 one track led to Hiroshima, and the army used it for eight months. In 1904 a special timetable was put on every main line in the country, with all trains at one slow speed, fourteen military trains each way a day on the Tokaido. The railroads carried about a million men to the harbors in twenty months, and nearly as many home.',
  },
  purchase: {
    title: 'The purchase of 1906',
    game: 'In January 1906 the cabinet publishes a list of the private railroads it means to buy. The Diet votes in March, and the bill passes. What you can fight for is your own roads. Tell the ministers that a road is a local line, or turn enough of the Diet against the bill, and it is left out. The Peers strike out short lines by themselves. What is left changes hands on fixed days between October 1906 and October 1907, and the owners are paid in five percent bonds.',
    points: ['The price is twenty times an average year\'s profit from the second half of 1902 to the first half of 1905, on what the road has cost, less its debts', 'A road that earned little gets nine tenths of what it cost', 'You can ask once for a better price', 'The army is behind the bill, so your moves on it count for half, and the same move made again for half of that', 'If the bill has fewer votes for it than against when March comes, the ministers leave out every road of yours to be sure of the rest', 'The bonds fetch less than their face, and can be sold on the Exchange', 'Shares in roads that will be bought rise toward the price'],
    history: 'The Lower House passed the bill on March 16 with thirty-two roads in it, by 243 votes to 109. The Peers cut the list to seventeen on March 27 and gave the government ten years instead of five. The Lower House took that the same evening, after a fight, by 214 to none, with the opposition gone from the hall. The seventeen cost about four hundred and eighty million yen. The Kansai fought it to the end, and the Tobu, the Nankai and the Narita were let off.',
  },
  lobbyist: {
    game: 'A man who knows the ministries. Spend on him each month and point him at the prefectures you need, and he opens doors for your licenses, shuts them on your rivals\', and speaks up before the Cabinet, and from the end of 1890 in the Diet.',
    history: 'The men who ruled Japan came from Satsuma and Choshu, and had been young together. It helped to have been young with one of them.',
  },
  debates: {
    title: 'Before the ministers',
    game: 'Measures before the Cabinet, and from 1890 the Diet, that touch the railroads, and licenses before each prefecture. Click a measure to work it. Send in a petition, take up the newspapers, give an evening in Shimbashi, or set your men on it. A license is worked from its own row.',
    history: 'The Railway Council of 1892 was made of officials, soldiers and members of both houses. Every member of the lower house wanted a line for his own valley, and called it drawing water to his own field.',
  },
  bosses: {
    title: 'Friends in office',
    game: 'Men with an uncle in every ministry. Retained, one warms a prefecture toward the railroads and pushes your business along. A fickle man may sell himself to a richer rival, and a careless one may talk.',
    history: 'Goto Shojiro led the people\'s movement until he was offered a ministry. Mishima Michitsune, governor of three prefectures in turn, built roads through them with forced labor and was hated in all three.',
  },
  legislatures: {
    title: 'The prefectures',
    game: 'A map of the prefectures, with the Cabinet, and from 1890 the Diet, in a tile out at sea, colored by the overlay you pick. Left-click one for its special projects and prices and whether your lobbyist works there. Right-click for its page. The Home Minister sends the governors. The landowners elect an assembly beside each, and half of it stands every second spring.',
    history: 'The domains of two hundred and sixty lords were made into prefectures in 1871 and shuffled until 1888. The assemblies opened in 1879. They could vote on the budget, and the governor could ignore the vote.',
  },
  congress: {
    title: 'The Cabinet and the Diet',
    game: 'Until 1890 a few ministers decide everything that binds the railroads. From the end of that year a Diet of two houses must vote the money, and its lower house is elected by men who pay fifteen yen in tax.',
    history: 'Ito Hirobumi went to Berlin and Vienna for a constitution and brought one home. It was given to the nation on February 11, 1889. One man in a hundred had a vote at the first election, and the parties that had fought the ministers for ten years won it.',
  },
  law: { history: 'The courts were new, and so were the laws, written by a Frenchman, Gustave Boissonade, and rewritten by Germans. A company was not sure what it was until the Commercial Code came into force for companies in 1893.' },
  fortune: { history: 'Iwasaki Yataro began as a farmer\'s son in Tosa and died in 1885 with the biggest fleet in Asia. The Mitsui had been rich for two hundred years and had nearly been ruined twice in the last twenty.' },
  backgrounds: { history: 'The government took the lords\' lands and the samurai\'s rice and gave them bonds. Some lost the lot in a shop within the year. The careful ones bought banks and railroads.' },
  exchange: {
    game: 'What your own money can buy besides railroad shares, such as the pension bonds of the lords and samurai, the government\'s loans, the shares of banks, spinning mills and steamers as they are founded, and rice, silk, tea and coal. Prices move with the harvest, the money market and the news.',
    history: 'Kabutocho had been the yard of a lord\'s mansion. Shibusawa Eiichi put the First National Bank on one side of the bridge and the Exchange on the other, and lived between them.',
  },
  broker: { history: 'The brokers of Kabutocho wore the apron and the paper frock of the rice dealers and settled their bargains by clapping hands. Many had come from selling foreign silver at Yokohama.' },
  orders: { history: 'The telegraph reached from Nagasaki to Hokkaido by 1875. Osaka prices had come over the hills by flag signal before that, in less than half an hour to Kyoto.' },
  conditions: { history: 'Paper money paid for the Satsuma war of 1877 and prices doubled. Matsukata burned the paper from 1881, and the price of rice fell by half. The banks were full by 1886 and everybody founded a company. It ended in 1890, with a bad harvest and all the calls falling due at once.' },
  barons: { history: 'Shibusawa Eiichi thought a company should belong to many people, and had a hand in five hundred of them. Iwasaki Yataro thought it should belong to him. They argued it out one evening in 1880 on a boat on the Sumida, and never agreed.' },
  ship: { history: 'Nearly everything heavy went by water. Rice, coal, sake and salt sailed round the coast, and the first railroads carried people, silk and charcoal.' },
  family: { history: 'A house without a clever son adopted one. The best clerk might marry the daughter, take the name, and run the business better than the sons would have.' },
  home: {
    game: 'The town you live in. The governor of its prefecture is a little kinder to a man of property who lives there.',
    history: 'Shibusawa lived at Kabutocho in a house like a Venetian palace. Iwasaki bought whole gardens of the old lords at Kiyosumi and Yushima, and had the stones brought by his own steamers.',
  },
  spending: { history: 'The Rokumeikan opened in 1883, so that foreigners could see Japan dance. The ministers\' wives learned the waltz, the papers called it a disgrace, and it was over in four years.' },
};
