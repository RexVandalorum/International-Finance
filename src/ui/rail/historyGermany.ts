import type { Biography } from './biographies';
import type { Episode, Figure, RailHistory } from './history';

// The History pages of the German states: the lives of the men who built
// their railroads, the great roads, and the episodes of the age that touched
// them. Dates are as the standard histories give them.

const S = 'germany-1844';

const chain = (...ids: string[]): [string, string][] => ids.slice(1).map((id, i) => [ids[i]!, id]);

export const GERMAN_BIOGRAPHIES: Biography[] = [
  {
    id: 'hansemann', scenario: S,
    born: '12 July 1790, Finkenwerder, near Hamburg', died: '4 August 1864, Schlangenbad',
    roads: ['Rhenish', 'Cologne and Minden'],
    paragraphs: [
      'A pastor\'s youngest son apprenticed to a shop at fourteen, Hansemann set up in the wool trade at Aachen in 1817 and was rich within ten years. He founded a fire insurance company that gave half its profit to workmen\'s savings and schools.',
      'He made the Rhenish Railway go through Aachen when Cologne meant it to go round, and then pushed through the Cologne and Minden. His pamphlet of 1837 on railroads and their shareholders was the first thing in Prussia to work out what one ought to cost and earn.',
      'The revolution of March 1848 made him Prussia\'s finance minister. He had told the United Diet the year before that in money matters good feeling has no place, and the sentence followed him to his grave. He was out by September. He founded the Disconto-Gesellschaft in 1851, and it became one of the great banks of the Continent.',
    ],
    accomplishments: ['Brought the Rhenish Railway to Aachen and the Belgian border', 'Helped to found the Cologne and Minden Railway', 'Founded the Disconto-Gesellschaft in 1851'],
    scandals: ['The Junkers never forgave him his land tax, and the democrats never forgave him his constables'],
  },
  {
    id: 'mevissen', scenario: S,
    born: '20 May 1815, Dülken, near Krefeld', died: '13 August 1899, Godesberg',
    roads: ['Rhenish'],
    paragraphs: [
      'The son of a thread manufacturer, Mevissen read Hegel and Saint-Simon at night and spun yarn by day. At twenty-nine he was president of the Rhenish Railway, and he held the chair for thirty-six years.',
      'He helped to found the newspaper that hired Karl Marx in 1842, sat at Frankfurt in 1848, and then gave up politics for banks. He ran the reborn Schaaffhausen bank, founded the Bank of Darmstadt with the Oppenheims, and put their money into mines, steel, insurance and spinning mills up and down the Rhine.',
      'When Prussia came to buy the Rhenish in 1879 he argued against it to the end. He left his library and a fortune to a school of commerce that became the University of Cologne.',
    ],
    accomplishments: ['President of the Rhenish Railway from 1844 to 1880', 'Founded the Bank of Commerce and Industry at Darmstadt in 1853', 'Endowed the school that became the University of Cologne'],
    scandals: ['The boom companies his banks floated in 1856 lost their shareholders a great deal in 1857'],
  },
  {
    id: 'harkort', scenario: S,
    born: '22 February 1793, Hagen', died: '6 March 1880, Hombruch, near Dortmund',
    roads: ['Düsseldorf and Elberfeld', 'Bergisch-Märkisch'],
    paragraphs: [
      'Harkort set up an engine works in the ruined castle at Wetter in 1819, with English mechanics who drank and English drawings he was not supposed to have. In 1825 he wrote that railroads would one day carry the coal of the Mark to the Rhine and to Bremen, and next year he laid a model of one in a garden at Elberfeld for the town to see.',
      'He built the first steamship to go from the Rhine to the sea, puddling furnaces and gasworks, and made money at none of it. He sat in the Prussian chamber for twenty years, asking for schools, sickness funds and an end to child labor.',
      'They called him the Father of the Ruhr. Other men had the Ruhr.',
    ],
    accomplishments: ['Built one of the first engine works in Germany, in 1819', 'Wrote the first call for railroads in Prussia, in 1825', 'Called for an end to child labor when most mill owners defended it'],
    scandals: ['His partners took the Wetter works from him when the losses grew too large'],
  },
  {
    id: 'borsig', scenario: S,
    born: '23 June 1804, Breslau', died: '6 July 1854, Berlin',
    roads: ['Berlin and Anhalt', 'Every road that bought an engine from him'],
    paragraphs: [
      'A carpenter\'s son who was asked to leave the Trade Institute for want of talent in chemistry, Borsig learned to cast iron at Egells\' foundry and in 1837 opened a works of his own by the Oranienburg gate, with fifty men.',
      'His first engine, in 1841, copied an American Norris with improvements, and beat a Stephenson in a race. In 1844 he showed the twenty-fourth. By 1854 he had built five hundred, and Prussia no longer bought engines abroad. The feast for the five hundredth was his last. He was fifty.',
    ],
    accomplishments: ['Built the first successful Prussian locomotive in 1841', 'Finished his five hundredth in 1854', 'Made the pumps for the fountains at Sanssouci'],
    scandals: ['Stephenson and Norris both had cause to know their own ideas in his early engines'],
  },
  {
    id: 'krupp', scenario: S,
    born: '26 April 1812, Essen', died: '14 July 1887, Villa Hügel, near Essen',
    roads: ['Cologne and Minden', 'Bergisch-Märkisch'],
    paragraphs: [
      'His father died leaving seven workmen, a recipe for cast steel and a pile of debts, and Alfred went into the works at fourteen. He lived on spoon rolls and coin dies for twenty years. The railroads made him. In 1852 he found how to forge a steel tire with no weld in it, and three interlocked tires became the mark of the firm.',
      'He showed a two-ton block of steel in London in 1851 and a steel cannon beside it. The Prussian army ordered three hundred guns in 1859. He built his men houses, a hospital and a bakery, and told them in return what newspapers to read.',
      'In the crash of the seventies he nearly lost it all to the banks, and swore never to owe them a pfennig again.',
    ],
    accomplishments: ['Patented the seamless steel railroad tire', 'Among the first on the Continent to make Bessemer steel, from 1862', 'Built workers\' housing, a sickness fund and pensions'],
    scandals: ['Sold guns to both sides, and offered them to Austria on the eve of the war of 1866', 'Forbade his men trade unions, and the Social Democratic paper'],
  },
  {
    id: 'bleichroder', scenario: S,
    born: '22 December 1822, Berlin', died: '18 February 1893, Berlin',
    roads: ['Cologne and Minden', 'Saint Gotthard Railway'],
    paragraphs: [
      'His father had made the firm the Rothschilds\' correspondent in Berlin, and Gerson inherited their trust with it in 1855. In 1859 the Rothschilds were asked to name a sound banker for the new envoy to Russia. They named him. The envoy was Otto von Bismarck.',
      'In 1865 he worked out how the Prussian state could raise the money for a war without its parliament, by selling the state\'s rights in the Cologne and Minden Railway. In 1871 he sat at Versailles to settle how France should pay five milliards. The Emperor made him a nobleman the next year. Only Abraham Oppenheim, among Prussian Jews who had not been baptized, had been raised so before him.',
      'He went nearly blind and went on working. The court used him, dined with him, and mocked him in its letters. In his last years the antisemitic press made him its favorite target, and the men he had made rich did not speak up.',
    ],
    accomplishments: ['Banker to Bismarck and to the Prussian state', 'Arranged the Cologne and Minden agreement of 1865', 'Helped to settle the French indemnity of 1871'],
    scandals: ['Bismarck\'s private investments passed through his hands while Bismarck made policy'],
  },
  {
    id: 'strousberg', scenario: S,
    born: '20 November 1823, Neidenburg, East Prussia', died: '31 May 1884, Berlin',
    roads: ['Tilsit and Insterburg', 'East Prussian Southern', 'Berlin and Görlitz', 'Romanian Railways'],
    paragraphs: [
      'Baruch Hirsch Strousberg went to London as a boy, was baptized, wrote for the papers and sold insurance. He came back to Berlin in 1855, and in 1862 English capitalists gave him a railroad to build from Tilsit to Insterburg.',
      'He paid contractors in shares at a price of his own choosing, sold the shares, and began the next line with the money. By 1870 he was building half a dozen railroads, owned mines, ironworks, a locomotive factory, a newspaper and a palace in the Wilhelmstrasse, and employed a hundred thousand men. They called him the Railroad King.',
      'The Romanian railroads broke him. In 1871 he could not pay their coupons. He failed in 1875, was locked up in Moscow, and wrote his memoirs there. He died poor, in Berlin.',
    ],
    accomplishments: ['Built some 1,700 miles of railroad in ten years', 'Gave Berlin its cattle market and market hall', 'Fed the poor of Berlin from soup kitchens of his own'],
    scandals: ['The Romanian bonds ruined thousands of small savers, and some dukes', 'Eduard Lasker denounced the Strousberg system in the Prussian chamber in 1873'],
  },
  {
    id: 'adolph', scenario: S,
    born: '27 July 1826, Aachen', died: '9 December 1903, Berlin',
    roads: ['Gotthard', 'Shantung'],
    paragraphs: [
      'David Hansemann\'s son ran a cloth mill at Eupen until his father called him to the bank in 1857. He ran the Disconto-Gesellschaft from 1864 until he died nearly forty years later, and was known for saying as little as he could.',
      'He put together the Prussia Consortium, the syndicate that sold every loan the Prussian state wanted from 1859, and later the loans of half the governments of Europe. He was behind the company that took New Guinea for Germany, and it lost money every year.',
    ],
    accomplishments: ['Made the Disconto-Gesellschaft the largest private bank in Germany', 'Led the Prussia Consortium', 'Raised the money for the Saint Gotthard tunnel'],
    scandals: ['His New Guinea Company ran a colony as a business, and its plantation laborers died in great numbers'],
  },
  {
    id: 'siemens', scenario: S,
    born: '21 October 1839, Torgau', died: '23 October 1901, Berlin',
    roads: ['Anatolian', 'Northern Pacific'],
    paragraphs: [
      'A young lawyer in the Prussian service, Georg Siemens was sent to Tehran in 1868 to get his cousin Werner a telegraph line to India, and got it. Two years later he was made a director of the new Deutsche Bank. He was thirty, and said himself that he knew nothing about banking.',
      'The bank was meant to finance trade abroad. He gave it small depositors as well, which the old houses thought undignified, and by 1900 it was the largest in Germany. He sold Germans the bonds of the Northern Pacific, and had to go and rescue them when it failed in 1893.',
      'In 1888 he took the Sultan\'s concession for a railroad to Angora, against the advice of nearly everybody and without much help from Bismarck. It was finished four years later. The line to Konya followed, and he spent his last years on the one to Baghdad. He sat in the Reichstag on and off, as a liberal and a free trader.',
    ],
    accomplishments: ['Built the Deutsche Bank from 1870 to 1900', 'Opened the Anatolian Railway to Angora in 1892 and Konya in 1896', 'Helped to found the electrical industry in Berlin'],
    scandals: ['Thousands of German savers had bought the Northern Pacific on his word'],
  },
  {
    id: 'gwinner', scenario: S,
    born: '6 April 1856, Frankfurt', died: '29 December 1931, Berlin',
    roads: ['Baghdad', 'Anatolian'],
    paragraphs: [
      'His father was the friend, lawyer and first biographer of the philosopher Schopenhauer. The son learned banking in Frankfurt, London and Madrid, and came to the Deutsche Bank in 1894. The Anatolian railroad was put in his care, and when Siemens died he had the Baghdad line as well.',
      'He got the concession in 1903 and spent eleven years looking for the money and for a way past the English, the French and the Russians. By June 1914 he had settled with all three. The tunnels through the Amanus and the Taurus were not finished. The line reached Baghdad in 1940, when neither the Sultan nor the Emperor was there to see it.',
    ],
    accomplishments: ['Signed the Baghdad concession in 1903', 'Bought into Romanian oil for the Deutsche Bank', 'Left one of the great private collections of minerals'],
    scandals: ['Critics in the Reichstag asked for years why German savings were building railroads in Turkey'],
  },
  {
    id: 'kirdorf', scenario: S,
    born: '8 April 1847, Mettmann', died: '13 July 1938, Mülheim an der Ruhr',
    roads: ['The coal lines of the Ruhr'],
    paragraphs: [
      'The family weaving mill failed when he was a young man, and Kirdorf went to work as a bookkeeper. In 1873 he became commercial director of the new Gelsenkirchen Mining Company, and he stayed for more than fifty years. By 1904 it was the largest coal company in Europe.',
      'He believed that the Ruhr was ruined by its own competition, and argued for one selling office until in 1893 there was one. He was in its chair until 1913. He would not speak with a trade union, in the strikes of 1889, 1905 and 1912 or at any other time, and said that a mine owner was master in his own house.',
      'He hated the republic that came after 1918, and in 1927 he joined Hitler\'s party and introduced him to other owners. He left it a year later over its attacks on the syndicate, and went back when it was in power.',
    ],
    accomplishments: ['Led the Gelsenkirchen Mining Company from 1873 to 1926', 'Founded the Rhenish-Westphalian Coal Syndicate in 1893'],
    scandals: ['Refused to meet a delegation of his own miners in 1905', 'Lent Hitler his name and his friends when few men of business would'],
  },
  {
    id: 'thyssen', scenario: S,
    born: '17 May 1842, Eschweiler', died: '4 April 1926, Landsberg Castle, near Kettwig',
    roads: ['His own works lines and his own Rhine harbor'],
    paragraphs: [
      'A small-town banker\'s son, Thyssen started a strip mill at Mülheim in 1871 with seventy men. From 1883 he bought up the shares of a colliery called the German Emperor, at Hamborn, until he had them all. In 1891 he lit a steelworks next to it, and went on to ore in Lorraine and Normandy, a harbor, ships, cement and gas.',
      'He would have no partners and hardly any shareholders. He traveled third class, wore his suits until they shone, and carried his luncheon with him. "If I rest, I rust" was his motto. His one extravagance was marble by Rodin.',
      'He joined the syndicates when he had to and fought for a bigger quota in all of them. By 1914 he was one of the three greatest steelmakers in Germany.',
    ],
    accomplishments: ['Built the first great German works to join coal, iron and steel in one place', 'Employed about fifty thousand people by 1914'],
    scandals: ['He and his wife divorced in 1885, and he fought his own children in the courts for years over the works', 'Asked the Emperor\'s government in 1914 to annex the ore fields of France'],
  },
  {
    id: 'stinnes', scenario: S,
    born: '12 February 1870, Mülheim an der Ruhr', died: '10 April 1924, Berlin',
    roads: ['Street railroads of the Ruhr'],
    paragraphs: [
      'Grandson of the man who first sent coal trains of barges down the Rhine, Stinnes worked some months as a miner and studied for one year in Berlin. At twenty-three he left the family firm and founded his own with fifty thousand marks.',
      'With Thyssen he bought into a small electric works at Essen in 1902 and turned it into the power company that lights the Rhineland to this day. He put failing mines together into the German-Luxemburg company, and paid with other men\'s credit whenever he could.',
      'In the inflation after the war he borrowed in marks, paid back in paper, and came to own or steer some fifteen hundred companies. An American magazine called him the new Emperor of Germany. He died in 1924, and within fifteen months it was all gone.',
    ],
    accomplishments: ['Built up the Rhenish-Westphalian Electric Company', 'Signed the agreement of 1918 that gave German workers the eight-hour day'],
    scandals: ['Pressed for Belgian workers to be sent to Germany by force in the First World War', 'Grew rich on an inflation that ruined the savings of a nation'],
  },
  {
    id: 'furstenberg', scenario: S,
    born: '28 August 1850, Danzig', died: '9 February 1933, Berlin',
    roads: ['The light railways of Lenz and Company'],
    paragraphs: [
      'The son of an amber merchant, Fürstenberg came to Berlin at twenty and learned his trade with Bleichröder. In 1883 he was given the Berliner Handels-Gesellschaft, which was nearly bankrupt. He kept it to one building without a single branch, and made it the banker of the electrical industry, the potash mines and the light railways.',
      'He is remembered for his tongue. When a stranger begged him for the spare berth in his sleeping car he said that he would think it over and let him know in the morning. He is supposed to have said that shareholders are stupid, because they give you their money, and insolent, because they want a dividend for it.',
    ],
    accomplishments: ['Rebuilt the Berliner Handels-Gesellschaft from 1883', 'Financed Rathenau\'s AEG', 'Found the capital for Lenz and Company\'s light railways in 1892'],
    scandals: ['Sat on dozens of boards at once, and was paid for all of them'],
  },
];

export const GERMAN_FIGURES: Figure[] = [
  {
    id: 'list', scenario: S, name: 'Friedrich List', role: 'Economist who drew the map',
    born: '6 August 1789, Reutlingen, Württemberg', died: '30 November 1846, Kufstein, Tyrol',
    roads: ['Leipzig and Dresden', 'Little Schuylkill, in Pennsylvania'],
    paragraphs: [
      'A tanner\'s son and professor who was jailed in Württemberg for asking for honest courts, List was let out on condition that he go to America. In Pennsylvania he opened a coal mine and one of its first railroads, and came home in 1832 as an American consul.',
      'In 1833 he printed a pamphlet with a map. It showed Germany covered by a net of railroads with Berlin, Leipzig and Frankfurt at its knots, and nearly every line on it was built. He got the Leipzig and Dresden started, and the directors gave him four thousand thalers and let him go.',
      'He wrote that a customs union and a railroad system were Siamese twins, and argued for both until his health and money were gone.',
    ],
    accomplishments: ['Planned a German railroad network in 1833', 'Started the Leipzig and Dresden Railway', 'Wrote The National System of Political Economy, still argued over'],
    scandals: ['Died by his own hand, a poor man, when the network he had drawn was half built'],
  },
  {
    id: 'vonderheydt', scenario: S, name: 'August von der Heydt', role: 'Prussian minister of trade',
    born: '15 February 1801, Elberfeld', died: '13 June 1874, Berlin',
    roads: ['Prussian Eastern', 'Lower Silesian-Märkisch', 'Prussian Western'],
    paragraphs: [
      'A banker\'s son from the Wuppertal, von der Heydt was minister of trade from December 1848 until 1862, under four governments that agreed on nothing else. He believed that railroads were too important to belong to shareholders.',
      'He built the Eastern Railway, bought the Lower Silesian, took a dozen others under state management and taxed the rest to pay for it. When Bismarck gave up the policy to pay for a war, he had already gone. When Bismarck took it up again in 1876, the plan was von der Heydt\'s.',
    ],
    accomplishments: ['Built the Eastern Railway to Königsberg', 'Brought half of Prussia\'s railroads under the state by 1860', 'Freed the Ruhr mines from state management'],
    scandals: ['The private companies said he ruined them with taxes and night trains so as to buy them cheap'],
  },
  {
    id: 'etzel', scenario: S, name: 'Karl Etzel', role: 'Engineer of the Württemberg State Railways',
    born: '6 January 1812, Stuttgart', died: '2 May 1865, Kemmelbach, Austria',
    roads: ['Württemberg State', 'Swiss Central', 'Brenner'],
    paragraphs: [
      'Etzel planned the lines that joined Heilbronn, Stuttgart, Ulm and Lake Constance, and at Geislingen took the main line up the face of the Swabian Alb at one in forty-four, where the wise had said no locomotive could follow. Pushing engines help the trains up it to this day.',
      'He went on to Switzerland and then to the Austrian Southern, and laid out the Brenner line over the Alps. He died of a stroke on a train, two years before it opened.',
    ],
    accomplishments: ['Built the Geislingen incline', 'Laid out the Brenner Railway'],
    scandals: [],
  },
  {
    id: 'lasker', scenario: S, name: 'Eduard Lasker', role: 'The deputy who read out the contracts',
    born: '14 October 1829, Jarotschin, Posen', died: '5 January 1884, New York',
    roads: [],
    paragraphs: [
      'A Jewish merchant\'s son from a small town in Posen, Lasker read law, spent some years in England, and came into the Prussian chamber in 1865. He helped to found the National Liberals, and had a hand in nearly every law of the new Empire. Bismarck needed him and could not stand him.',
      'On 7 February 1873 he told the chamber how railroad concessions were come by in Prussia. Privy Councilor Hermann Wagener, one of Bismarck\'s closest men, had taken a profit on the Pomeranian Central Railway. So had Prince Putbus and others on theirs. A commission sat fifty-six times and wrote a report of a thousand pages. Wagener was dismissed and fined, and the minister of trade resigned.',
      'The report said that railroads were best run by the state. Six years later that was the use Bismarck made of it.',
    ],
    accomplishments: ['Exposed the trade in railroad concessions in 1873', 'Helped to give Germany one code of civil law'],
    scandals: ['When he died in New York the House of Representatives sent its condolences to the Reichstag, and Bismarck sent them back'],
  },
  {
    id: 'maybach', scenario: S, name: 'Albert von Maybach', role: 'The minister who bought the railroads',
    born: '29 November 1822, Werne, Westphalia', died: '21 January 1904, Berlin',
    roads: ['Upper Silesian', 'The Prussian State Railways'],
    paragraphs: [
      'A lawyer from a small town in Westphalia, Maybach spent his life in other people\'s railroads. He ran the Upper Silesian for the state, worked in the ministry of trade, and in 1874 was given the Imperial Railway Office, which could give advice and not orders. He left it after two years.',
      'Bismarck made him Prussia\'s minister of trade in March 1878 and of public works the next year. He wrote to the companies one after another and offered their shareholders a rent. When the directors complained that the Exchange was gambling on his letters, he told the chamber that the Exchange was a poison tree. The phrase followed him about for the rest of his life.',
      'He ran what he had bought as one business, with eleven directorates in place of dozens of companies, and it paid. The Emperor Frederick made him a nobleman in 1888. The Emperor William let him go in 1891.',
    ],
    accomplishments: ['Bought nearly all of Prussia\'s private railroads between 1879 and 1887', 'Finished the Berlin City Line'],
    scandals: ['Speculators made fortunes in the roads he wrote to'],
  },
];

const CM_1847 = chain('cologne', 'dusseldorf', 'duisburg', 'oberhausen', 'dortmund', 'hamm', 'bielefeld', 'minden');
const CM_1862 = [...CM_1847, ...chain('oberhausen', 'wesel'), ...chain('cologne', 'siegen', 'giessen')];
const RH_1843 = chain('cologne', 'aachen');
const RH_1859 = [...RH_1843, ...chain('cologne', 'bonn', 'koblenz', 'mainz')];
const EAST_1853 = [...chain('kreuz', 'bromberg', 'dirschau', 'danzig'), ...chain('marienburg', 'elbing', 'konigsberg')];
const EAST_1860 = [...chain('frankfurt-oder', 'kustrin', 'landsberg', 'kreuz', 'bromberg', 'dirschau', 'marienburg', 'elbing', 'konigsberg', 'insterburg', 'eydtkuhnen'), ...chain('dirschau', 'danzig')];
const BAV_1849 = [...chain('munich', 'augsburg', 'nuremberg', 'bamberg', 'hof')];
const BAV_1854 = [...BAV_1849, ...chain('augsburg', 'kempten', 'lindau'), ...chain('bamberg', 'schweinfurt', 'wurzburg', 'aschaffenburg'), ...chain('augsburg', 'ulm')];

export const GERMAN_RAIL_HISTORIES: RailHistory[] = [
  {
    id: 'koln-minden', scenario: S, name: 'Cologne and Minden', began: '1843, under a Prussian concession',
    people: ['David Hansemann', 'Abraham Oppenheim', 'Gerson Bleichröder'],
    paragraphs: [
      'It was meant to join the Rhine to the Weser and so to the sea without paying the Dutch a toll. Its directors chose the flat way through the villages of Oberhausen, Gelsenkirchen and Dortmund and missed the hill towns, whose people never forgave them. Under the flat way lay the Ruhr coal.',
      'The King took a seventh of the shares and guaranteed three and a half percent on the rest. It never needed the guarantee. In the sixties it paid its holders fifteen percent, and in 1865 it bought the King out.',
    ],
    milestones: [['1847', 'Opens throughout, and joins the Rhine to Berlin'], ['1859', 'The bridge at Cologne'], ['1862', 'Reaches Siegen and Giessen'], ['1865', 'Buys back the state\'s rights'], ['1879', 'Bought by the state']],
    eras: [
      { year: 1847, title: 'Rhine to Weser', note: 'From Deutz, across the river from Cologne, to the Hanoverian border.', links: CM_1847 },
      { year: 1862, title: 'To Holland and the ore', note: 'Down the Rhine to Emmerich, and up the Sieg to the iron.', links: CM_1862 },
    ],
  },
  {
    id: 'rheinische', scenario: S, name: 'Rhenish', began: '1837, under a Prussian concession',
    people: ['Ludolf Camphausen', 'David Hansemann', 'Gustav Mevissen'],
    paragraphs: [
      'Cologne\'s answer to the Dutch, who taxed every barge on the lower Rhine. It ran west to Antwerp through hills that needed tunnels at Königsdorf and Nirm and an incline out of Aachen, and in October 1843 it was the first railroad in the world to join two capitals of trade across a border.',
      'Mevissen took it up the Rhine past the castles, and then across it into the Ruhr, where it fought the Cologne and Minden for every pit until the state bought them both.',
    ],
    milestones: [['1841', 'Cologne to Aachen'], ['1843', 'Joined to Belgium and Antwerp'], ['1859', 'Up the Rhine to Bingen'], ['1866', 'Crosses into the Ruhr'], ['1880', 'Bought by the state']],
    eras: [
      { year: 1843, title: 'The Iron Rhine', note: 'By Düren to Aachen and the Belgian line.', links: RH_1843 },
      { year: 1859, title: 'Up the river', note: 'By Bonn and Koblenz to the Hessian line at Bingen.', links: RH_1859 },
    ],
  },
  {
    id: 'ostbahn', scenario: S, name: 'Prussian Eastern', began: '1847, stopped the same year, and begun again in 1849',
    people: ['King Frederick William IV', 'August von der Heydt', 'Karl Lentze'],
    paragraphs: [
      'Four hundred miles of rye and pine from Berlin to the Russian border, for which no private company would bid. The King asked his United Diet for the money in 1847. It wanted a constitution first. The railroad had to wait for a revolution.',
      'Karl Lentze\'s bridge at Dirschau crossed the Vistula in six spans of four hundred feet on iron lattices, and was the longest in Europe when it opened in 1857. Until then passengers walked over the ice, or were rowed between the floes.',
    ],
    milestones: [['1847', 'The United Diet refuses the loan'], ['1853', 'Trains reach Königsberg'], ['1857', 'The bridges at Dirschau and Marienburg'], ['1860', 'Joined to Russia at Eydtkuhnen'], ['1867', 'A shorter way opens to Berlin']],
    eras: [
      { year: 1853, title: 'In pieces', note: 'Two lines with a river between them.', links: EAST_1853 },
      { year: 1860, title: 'Berlin to Russia', note: 'By way of Frankfurt on the Oder and the two great bridges.', links: EAST_1860 },
    ],
  },
  {
    id: 'bayern', scenario: S, name: 'Bavarian State', began: '1841, by treaty with Saxony',
    people: ['King Ludwig I', 'Paul Camille von Denis', 'Joseph Anton von Maffei'],
    paragraphs: [
      'Ludwig I put his faith in a canal from the Danube to the Main, which nobody used. Under a treaty with Saxony he then built a railroad from Lindau on Lake Constance to Hof in the far north, mile by mile, out of the taxes.',
      'At the Schiefe Ebene near Neuenmarkt it climbs five hundred feet in four miles, and was one of the first main lines to do so with no rope to help. When the money ran out in 1856 the King let a private company build the east.',
    ],
    milestones: [['1844', 'Nuremberg to Bamberg'], ['1848', 'The Schiefe Ebene, and Hof'], ['1853', 'Lindau'], ['1854', 'Aschaffenburg'], ['1876', 'Buys the Eastern company']],
    eras: [
      { year: 1849, title: 'South to north', note: 'Munich and Augsburg to the Saxon border at Hof.', links: BAV_1849 },
      { year: 1854, title: 'Lake Constance and the Main', note: 'To Lindau, Ulm, Würzburg and Aschaffenburg.', links: BAV_1854 },
    ],
  },
];

export const GERMAN_EPISODES: Episode[] = [
  {
    id: 'many-germanies', scenario: S, title: 'Many Germanies', years: '1815 to 1866',
    paragraphs: [
      'The Congress of Vienna left thirty-nine German states in a loose Confederation, with an Austrian in the chair at Frankfurt. Each had its own ruler, army, laws and stamps, and there were two chief coins, the thaler of the north and the gulden of the south.',
      'Each looked at a railroad as it looked at a road, as something that brought trade to its own towns and ought not to help its neighbor\'s. Brunswick, Baden, Hanover, Bavaria and Württemberg built their own. Prussia, bound by a promise to borrow nothing without a parliament, left it to companies. Hesse, Frankfurt and Darmstadt argued for years over which bank of the Main a line should follow.',
      'The railroads joined them regardless. By 1850 a man could ride from Kiel to Munich. He passed a dozen borders, and at each one somebody looked at his papers.',
    ],
    milestones: [['1815', 'The German Confederation'], ['1834', 'The Customs Union'], ['1835', 'Nuremberg to Fürth'], ['1846', 'The Union of German Railroad Administrations'], ['1848', 'A German parliament at Frankfurt'], ['1866', 'Prussia breaks the Confederation']],
  },
  {
    id: 'march-1848', scenario: S, title: 'Railroads and the revolution', years: '1847 to 1849',
    paragraphs: [
      'The hungry winter of 1846 threw the railroad navvies out of work with everyone else, and the King of Prussia chose that spring to ask for a loan. The United Diet of 1847 told him that a railroad to Königsberg would have to wait until there was a parliament that met every year.',
      'The next March there were barricades in Berlin. Two railroad presidents from the Rhine, Camphausen and Hansemann, were called in to govern, and lasted until the autumn. Teamsters and bargemen tore up the Taunus line, which had taken their bread.',
      'When the Prussian army went to put down the rising in Baden in 1849 it traveled by train, and so had the delegates, the newspapers and the Baden rebels. All sides noticed.',
    ],
    milestones: [['April 1847', 'The potato riots in Berlin'], ['June 1847', 'The Diet refuses the Eastern Railway loan'], ['March 1848', 'Barricades in Berlin'], ['May 1848', 'The Frankfurt parliament'], ['July 1849', 'The last rebels surrender at Rastatt']],
  },
  {
    id: 'antisemitism', scenario: S, title: 'Jewish bankers and the hatred they met', years: '1812 to 1893',
    paragraphs: [
      'A great part of the money that built Germany\'s railroads passed through Jewish banking houses, the Rothschilds at Frankfurt, the Oppenheims at Cologne, the Bleichröders and Mendelssohns at Berlin. The reason was plain. For centuries the guilds, the land, the army and the civil service had been shut to Jews, and lending had not.',
      'Prussia made its Jews citizens in 1812 and then took much of it back. Until 1869, when the North German Confederation struck religion out of its laws, a Jew could own a railroad and could not be a judge, an officer or a village mayor. Many were baptized to get past the door. Others would not be.',
      'When the boom of the early seventies broke in 1873, a great many people looked for someone to blame. Most of the promoters who had fleeced them were not Jews, and many were noblemen. The papers wrote about Strousberg and Bleichröder. Otto Glagau told the readers of a family weekly in 1874 that the swindlers were nine tenths Jewish, which was a lie. The court preacher Adolf Stoecker made a political party of it in 1878, and the historian Heinrich von Treitschke gave it a professor\'s blessing the next year. The word antisemitism itself dates from then.',
      'In 1893 sixteen members were elected to the Reichstag on no other program. The larger parties took up some of it to win their voters back, and by 1912 there was little left of the small ones. It outlived the crash that fed it. What was said in those years about bankers and railroads was printed again, nearly word for word, in the 1920s, by men who meant to act on it, and did.',
    ],
    milestones: [['1812', 'Prussia makes its Jews citizens, with exceptions'], ['1819', 'The Hep-Hep riots'], ['1869', 'The North German Confederation grants equal rights'], ['1873', 'The crash'], ['1878', 'Stoecker founds his party in Berlin'], ['1879', 'Treitschke\'s essay, and the first League of Antisemites'], ['1880', 'Theodor Mommsen and seventy-four other Berlin notables publish a protest against it']],
  },
  {
    id: 'state-or-company', scenario: S, title: 'The state or the company', years: '1838 to 1862',
    paragraphs: [
      'Prussia\'s railroad law of 1838 let companies build, and wrote into every concession that the state might one day buy. For ten years the state did little but guarantee interest and grumble about night trains.',
      'August von der Heydt read the law from the other end. From 1849 he built where no company would, took over roads that could not pay their way, and in 1853 put a tax on the profits of the rest and spent it buying their shares. By 1860 half of Prussia\'s railroads were in the hands of the state.',
      'Then the chambers turned liberal and the King wanted his money for soldiers, and the buying stopped. The law stayed on the books.',
    ],
    milestones: [['1838', 'The Prussian railroad law'], ['1842', 'Prussia guarantees interest on five lines'], ['1852', 'The state buys the Lower Silesian-Märkisch'], ['1853', 'The railroad tax'], ['1859', 'The tax money is turned to other uses'], ['1862', 'Von der Heydt leaves the ministry of trade']],
  },
  {
    id: 'railroad-tax', scenario: S, title: 'The Crown\'s railroad shares', years: '1842 to 1870',
    paragraphs: [
      'In 1842 Prussia, which could not borrow without calling a parliament, found another way to have railroads. It set aside a fund, took a seventh of the stock of the lines it wanted, and guaranteed the other shareholders three and a half percent. The Cologne and Minden, the Lower Silesian and the Upper Silesian were built on that promise.',
      'August von der Heydt, a banker from Elberfeld and minister of trade from the end of 1848, saw what could be done with it. When a road had to call on the guarantee he put in royal directors. When one asked for a loan, he asked for the management. By 1857 he ran the Lower Silesian, the Bergisch-Märkisch, the Aachen and Düsseldorf, the Stargard and Posen, the Wilhelm and the Upper Silesian.',
      'The law of May 30, 1853, taxed the private railroads by their profits, and spent the money on their own shares. Von der Heydt reckoned that in some decades the state would own them all, and that they would have paid for it. The liberals who came in with the New Era did not care for the idea, and in 1859 the money went into the budget with the rest.',
      'Bismarck cared for it still less when he needed cash. On July 18, 1865, the Cologne and Minden paid thirteen million thalers to be rid of the Crown\'s right to buy it. The next year he had his war.',
    ],
    milestones: [['1842', 'The railroad fund'], ['1850', 'Royal directors on the Lower Silesian'], ['1853', 'The railroad tax'], ['1857', 'The Upper Silesian goes the same way'], ['1859', 'The tax goes to the budget'], ['1865', 'The Cologne and Minden buys its freedom']],
  },
  {
    id: 'war-by-timetable', scenario: S, title: 'War by timetable', years: '1859 to 1871',
    paragraphs: [
      'Helmuth von Moltke wrote about railroads before there were many to write about, and sat on the board of the Berlin and Hamburg. As chief of the General Staff he gave them an office of their own. It wanted to know of every line how many trains a day it could pass, where they could be watered, and how long a corps took to get off them.',
      'In 1866 the Prussians had five lines to the border of Saxony and Bohemia, and the Austrians had one. A hundred and ninety-seven thousand men came up in three weeks. Behind them it went badly. Stores were sent forward that nobody could unload, and thousands of loaded cars stood on the sidings, so the men in front went hungry.',
      'By 1870 there was a plan for every day. Six lines from the north and three from the south ran without a halt, and in eighteen days the German armies stood on the French frontier. The French had double track nearly all the way and no plan at all. Generals telegraphed to Paris to ask where their brigades were.',
      'The peace brought the first railroad that belonged to all Germany, the lines of the French Eastern Company in Alsace and Lorraine. They were counted as three hundred and twenty-five million francs of the five thousand million that France had to pay.',
    ],
    milestones: [['1864', 'Troop trains to Holstein'], ['1866', 'Five lines to Bohemia'], ['1870', 'Nine lines to the Rhine'], ['1871', 'The Imperial Railways in Alsace-Lorraine']],
  },
  {
    id: 'empire-1871', scenario: S, title: 'From thirty-nine states to one Empire', years: '1864 to 1871',
    paragraphs: [
      'Prussia and Austria took Schleswig and Holstein from Denmark in 1864, and could not agree what to do with them. Two years later they fought, and most of the other governments took the Austrian side. It cost four of them their existence. Hanover, Electoral Hesse, Nassau and the free city of Frankfurt became Prussian, and for the first time the two halves of the kingdom touched.',
      'The rest of the north joined a Confederation with a Reichstag elected by every man of twenty-five. The south kept its kings and its railroads, and sent deputies to Berlin to talk about tariffs. In the summer of 1870 it went to war beside Prussia, and in January 1871 William became German Emperor, in the palace of the kings of France.',
      'The new constitution gave the Empire a watch over the railroads and hardly any power to use it. Some fifty managements still set their own rates. Bismarck thought the Empire should buy them all, and spent the next years finding out how many kings would rather it did not.',
    ],
    milestones: [['1864', 'War with Denmark'], ['1866', 'Königgrätz and the annexations'], ['1867', 'The North German Confederation'], ['1870', 'War with France'], ['1871', 'The Empire']],
  },
  {
    id: 'founders-boom', scenario: S, title: 'The founders\' years', years: '1870 to 1879',
    paragraphs: [
      'On 11 June 1870 the North German Confederation let anybody found a joint-stock company who could fill in a form. A year later France began to pay five thousand million francs. The governments used the money to pay off their debts, and the people who had held the debt looked for something else. Between 1871 and 1873 Prussia founded nine hundred and twenty-eight companies, ironworks, breweries, banks and whole suburbs.',
      'The founders bought a works, sold it to a company of their own for twice the price, and sold the company to the public. Railroads were done in the same way. A general contractor asked far more than the line would cost, took his pay in shares, and passed them on. The road opened owing dividends on money that had never been spent on it.',
      'Vienna broke on 9 May 1873, and Berlin in October, when the Quistorp bank failed. In two years the shares of four hundred and forty-four German companies lost two thousand million marks. Trade did not collapse so much as sag. Iron fell to half its price, wages went down with it, and it was 1879 before anyone spoke of better times.',
      'Germans had thought of free trade and free enterprise as things that went with being free. After 1873 a great many wanted protection from both.',
    ],
    milestones: [['1870', 'Companies no longer need leave to exist'], ['1871', 'The first of the French gold'], ['1872', 'Shares at their highest, in November'], ['1873', 'Lasker\'s speech, and the crash'], ['1875', 'Strousberg is bankrupt'], ['1879', 'The tide turns']],
  },
  {
    id: 'imperial-railroads', scenario: S, title: 'The railroads that Bismarck could not buy', years: '1873 to 1878',
    paragraphs: [
      'The constitution of 1871 told the Empire to see that German railroads were run as one. In June 1873 the Reichstag gave it an office to do so. The Imperial Railway Office could inspect and advise. It drafted two railroad laws, and the states buried both. Its president, Albert Maybach, resigned.',
      'So Bismarck tried to buy. In the spring of 1876 he had the Prussian chamber vote to sell the Prussian state\'s railroads to the Empire, as the beginning of one imperial system. The Exchange was delighted. The other kings were not. Bavaria had bought its Eastern Railway the year before, and Saxony now bought every private line it could find, so that Berlin should have nothing to begin with.',
      'By the end of 1877 the plan was dead. Bismarck still had one state whose chamber would vote for him. In March 1878 he made Maybach a minister, and the private railroads of Prussia began to wonder what they were worth.',
    ],
    milestones: [['1873', 'The Imperial Railway Office'], ['1875', 'Bavaria buys the Eastern'], ['1876', 'The offer to the Empire, and Saxony\'s answer'], ['1877', 'The plan is given up'], ['1878', 'Maybach becomes minister']],
  },
  {
    id: 'state-buys', scenario: S, title: 'The state buys the railroads', years: '1879 to 1889',
    paragraphs: [
      'In the summer of 1879 there were twelve thousand miles of railroad in Prussia, and private companies owned half. Six years of bad trade had halved their dividends and frightened their shareholders. The state offered them a fixed rent for good, in its own four percent bonds. A holder of the Berlin and Stettin was to have four and three quarters on a share that had just paid three and two thirds, and one of the Rhenish six and a half.',
      'Two thirds of the votes had to agree. At the Magdeburg and Halberstadt it was 13,140 to 6,441. The Cologne and Minden stood at par in the autumn and at 141 in November. People who had been sure that the state would ruin the railroads now worried that it might not get round to theirs.',
      'The Landtag passed the first bill in December, by 216 votes to 160. The Center feared for the small man and Progress for the free one, and both said that a minister with an army of railwaymen and an income of his own would need no parliament. The liberals got promises that the profits would go first to pay the railroad debt, and that merchants would sit on councils to be asked about rates. The Rhenish followed two months later, the Bergisch-Märkisch in 1882, the Upper Silesian and the Berlin and Hamburg in 1884.',
      'The state ran them well and cheaply, and kept the profit. Within ten years the railroads brought Prussia more than its taxes on income did. A government with that much money of its own did not have to ask the Landtag for much, which was what the liberals had said, and Bismarck had thought.',
    ],
    milestones: [['1879', 'The first letters in June, and the first four roads in December'], ['1880', 'The Rhenish and the Berlin, Potsdam and Magdeburg'], ['1882', 'The Bergisch-Märkisch, the Thuringian and the Berlin and Anhalt'], ['1884', 'The Silesian roads, the Berlin and Hamburg and the Altona and Kiel'], ['1887', 'The last of the small ones']],
  },
  {
    id: 'private-age', scenario: S, title: 'If the vote had gone the other way', years: '1879 to 1914',
    paragraphs: [
      'No purchase bill was ever beaten. If you beat them, everything after December 1889 in this game is a guess at a Germany that never was, set among things that happened.',
      'There is something to guess from. France, England and the United States kept their great railroads in private hands until after the war, and argued about rates the whole time. In Germany a few private lines lived on beside the state, the Lübeck and Büchen among them, which paid good dividends until 1938. And the money that the state paid out for railroads after 1879 did what it does here. It went into coal, steel, electricity, light railways and foreign loans.',
      'In fact the Prussian state railroads became the largest employer in the world, with half a million men by 1913. They earned a clear profit in every one of those years, and paid for a good part of what the kingdom spent.',
    ],
    milestones: [['1890', 'Mecklenburg takes back its railroad'], ['1897', 'Prussia and Hesse buy the Hessian Ludwig and run their lines as one'], ['1909', 'Bavaria buys the Palatine Railways'], ['1913', 'The Prussian and Hessian state railroads run more than twenty-four thousand miles']],
  },
  {
    id: 'coal-and-steel', scenario: S, title: 'The syndicates', years: '1893 to 1914',
    paragraphs: [
      'In the slump after 1873 the pits of the Ruhr sold coal below what it cost to raise, because a pit that stops fills with water. For twenty years their owners signed agreements to raise less, and broke them. On February 16, 1893 ninety-eight companies gave up selling altogether. One office at Essen would sell for all of them, at one price, and each had a quota.',
      'It worked. The price of coal rose slowly and hardly ever fell. In the coal famine of 1900 the office was slow to raise it, and pointed to that for years. The steel firms at first stayed out, since they owned pits and burned their own coal. They came in in 1903, and in March 1904 they made a Steelworks Union for rails, sleepers and beams at Düsseldorf.',
      'An American who agreed a price with his competitors could go to prison under the act of 1890. A German who broke such an agreement could be sued for it. The high court at Leipzig said so in 1897. By 1914 there were several hundred cartels in Germany, for everything from potash to cement.',
    ],
    milestones: [['1879', 'The first agreement to raise less coal'], ['1893', 'The Coal Syndicate at Essen'], ['1897', 'The high court upholds a cartel contract'], ['1904', 'The Steelworks Union, and the fight over the Hibernia mines'], ['1913', 'The Syndicate sells more than nine tenths of Ruhr coal']],
  },
  {
    id: 'light-railways', scenario: S, title: 'Light railways', years: '1892 to 1914',
    paragraphs: [
      'By 1890 a farmer in Pomerania could send his potatoes to London once he had got them to the station, which was twelve miles off on a sand road. Lines to fetch them could never pay under the law of 1838, with its gates, signals and stationmasters. The law of July 28, 1892 let the district president license a light railway with hardly any rules at all.',
      'Friedrich Lenz, a builder of Stettin, was ready for it. He went into partnership with the districts, which gave the land, and from 1895 the state had a fund to help. He put down narrow track along the edge of the high road, with a tin shed for a station and one guard who also sold the tickets.',
      'By 1914 Prussia had more than six thousand miles of light railways, not counting the street railroads. The squires got their beets to the sugar mill, their laborers got to the town, and a good many of those did not come back.',
    ],
    milestones: [['1892', 'The light railways law, and Lenz and Company'], ['1895', 'The state fund'], ['1914', 'More than six thousand miles']],
  },
  {
    id: 'baghdad', scenario: S, title: 'The railroad to Baghdad', years: '1888 to 1914',
    paragraphs: [
      'The Sultan wanted a railroad that could carry an army to his frontiers, and had no money. He offered to make up the income of any company that built one to a fixed sum on each kilometer. In October 1888 he gave the first concession to the Deutsche Bank, since Germany was the one great power that did not want a piece of his empire.',
      'It worked better than anyone had expected. The trains reached Angora in 1892 and Konya in 1896, and grain that had rotted in the villages went to Constantinople. The peasants\' tithes were collected at the stations by a European office before the Sultan\'s treasury saw them, and paid the guarantee.',
      'The next step was Baghdad and the Gulf. The Germans asked the English and the French to join, and in 1903 the London papers talked the government out of it. A bank\'s railroad became a question between empires. The company built on slowly by itself. In 1908 the Young Turks overthrew the Sultan, looked at his contracts, and kept them.',
      'In June 1914 the last of the quarrels was settled on paper. In 1915 the unfinished line carried Armenians to their deaths in the Syrian desert, in goods wagons, and many of them were made to buy tickets. Some of its German engineers hid people and wrote home about what they saw, and Berlin told them to be quiet.',
    ],
    milestones: [['1888', 'The Angora concession'], ['1892', 'Trains reach Angora'], ['1896', 'Konya'], ['1903', 'The Baghdad concession'], ['1908', 'The Young Turks'], ['1914', 'Agreement with England, in June'], ['1940', 'The first train through to Baghdad']],
  },
  {
    id: 'canal-rebels', scenario: S, title: 'The canal rebels', years: '1899 to 1905',
    paragraphs: [
      'The Emperor wanted a canal from the Rhine to the Elbe. The Ruhr wanted it for its ore, and the minister of railroads for the coal trains that he could no longer find room for. The landowners of the east did not want American wheat brought into the middle of Prussia by barge.',
      'In August 1899 the Prussian chamber threw the bill out. Many of the Conservatives who voted against it were district presidents and commissioners, officials of the King who had put it forward. He had some twenty of them suspended by telegram, and forbade them the court. They were all back in their offices, or in better ones, within a few years.',
      'A second bill was withdrawn in 1901. The third passed in 1905, when the stretch from Hanover to the Elbe had been taken out of it. The gap was closed in 1938.',
    ],
    milestones: [['1899', 'The Dortmund and Ems Canal opens, and the great canal is voted down'], ['1901', 'The second bill is withdrawn'], ['1905', 'The canal to Hanover is voted'], ['1914', 'The Rhine and Herne Canal opens'], ['1916', 'Barges reach Hanover'], ['1938', 'The canal reaches the Elbe']],
  },
  {
    id: 'august-1914', scenario: S, title: 'The railroads go to war', years: '1914',
    paragraphs: [
      'On August 1, 1914, at five in the afternoon, Germany ordered its army to mobilize. The railroad section of the General Staff had rewritten the timetable every winter for forty years. The Emperor asked that evening whether the whole of it could be sent east, and Moltke\'s nephew told him that it was not possible to improvise the movement of a million men.',
      'The railroads were put under the army from the second day. In about two weeks they ran some eleven thousand trains and moved more than three million men and eight hundred and sixty thousand horses. Over the Hohenzollern bridge at Cologne a train went west every ten minutes for a fortnight, at the same slow speed, so that none could catch up another.',
      'Nothing ever ran better. It was the last thing in the war that went by the timetable.',
    ],
    milestones: [['July 28', 'Austria declares war on Serbia'], ['July 30', 'The Exchange at Berlin quotes no more prices'], ['August 1', 'The order to mobilize'], ['August 6', 'The great movement west begins'], ['August 17', 'The armies are in place']],
  },
];
