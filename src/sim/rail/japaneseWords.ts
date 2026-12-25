import type { BridgeType, BridgeTypeInfo } from './bridgeTypes';
import type { CraftGroup } from './labor';
import type { Generation, TechPart } from './technology';

// What things are called on a Japanese railroad of the 1880s: its bridges,
// contractors, engines, men and lawsuits, and who breaks when money is short.
// The state's lines were laid by British engineers and worked by the British
// rule book, so the plant is British until the colliery men of Hokkaido send
// to Pittsburgh for theirs.

export const JAPANESE_BRIDGES: Partial<Record<BridgeType, Partial<BridgeTypeInfo>>> = {
  ferry: { label: 'Steamer and lighters', blurb: 'The train stops at one bank and the passengers and rice go over by boat to another. Cheap, but every load is lifted twice, and nothing crosses in a flood.' },
  wood: { label: 'Timber trestle', blurb: 'Cedar and chestnut on driven piles, the way the first bridge over the Rokugo was built. Quick and cheap, but these rivers rise twenty feet in a typhoon.' },
  stone: { label: 'Brick arches', blurb: 'Arches of Japanese brick on deep wells. They will outlast the company, unless the ground shakes.' },
  iron: { label: 'Iron trusses', from: 1870, blurb: 'Hundred-foot trusses shipped in pieces from England, on brick wells sunk into the gravel, after the drawings of Mr. Pownall of the Railway Bureau.' },
  steel: { label: 'Steel spans', from: 1887, blurb: 'Two-hundred-foot spans of steel, enough to cross the Kiso or the Tenryu with half the piers.' },
};

export const JAPANESE_CONTRACTORS: Record<string, { name: string; blurb: string }> = {
  local: { name: 'Village gangs', blurb: 'Farmers along the route, each headman with a mile or two to build between harvests under your own engineer. Fair prices and steady work.' },
  casement: { name: 'The Kajima house', blurb: 'Carpenters to the foreign merchants of Yokohama until the government asked them to try a railroad. They move their gangs from line to line with their own barracks and cooks, and grade faster than anyone in Japan.' },
  crocker: { name: 'The Osaka tunnel men', blurb: 'They learned their trade in the silver mines at Ikuno and will bore through anything. They are not cheap, and they keep their own books.' },
  bascom: { name: 'Tamegoro and Company', blurb: 'The lowest tender in every prefecture. Their bills have a way of growing, and their ballast of shrinking.' },
};

export const JAPANESE_WORKS = {
  station: { label: 'Grand station', blurb: 'Red brick, a clock, and a separate entrance for the nobility, where people are asked to keep their clogs on. It draws the first class and the express trade.' },
  yard: { label: 'Freight yard and workshops', blurb: 'Room to sort wagons and mend engines, for lower running costs and the road kept in better order.' },
  elevator: { label: 'Rice warehouses', blurb: 'White-walled storehouses beside the line, where a dealer can leave his bales and borrow on them. The rice goes by the road that has them.' },
  docks: { label: 'Pier and lighter basin', blurb: 'Your own pier, so cargo moves from ship to wagon without a lighterman.' },
  colliery: { label: 'Coal mine', blurb: 'Sink a pit of the company\'s own beside the line. Every ton it raises rides your wagons.' },
  furnace: { label: 'Iron and rail works', blurb: 'A furnace on your sidings takes ore and coke in and sends pig iron and rails out, all of it over your line.' },
  sawmill: { label: 'Sawmill and timber yard', blurb: 'Steam saws at the foot of the cedar forest. The boards go by rail and no longer by raft, and your tie contractor is next door.' },
  saltworks: { label: 'Salt works', blurb: 'Salt pans on the tide flats of your own ground, and every bag of it ships by your road.' },
  stockpens: { label: 'Cattle yard and market', blurb: 'Pens on the line for the black cattle of Tajima and the horses of Nambu. The army buys, and since the Emperor ate beef so does Tokyo.' },
  housing: { label: 'Company houses', blurb: 'Long rows of company rooms, each with a share of a well and a bath. The men stay on, work steadier, and are slower to strike.' },
};

export const JAPANESE_GENERATIONS: Record<TechPart, Generation[]> = {
  engines: [
    { year: 1872, rating: 1.8, name: 'English tank engines', blurb: 'Ten little tank engines from five English makers, with English drivers paid more than a minister\'s secretary.' },
    { year: 1876, rating: 2.2, name: 'Kitson and Sharp Stewart goods engines', blurb: 'Six small wheels and a tender. They will pull twenty wagons to Kyoto, and Japanese drivers have the regulators at last.' },
    { year: 1882, rating: 2.7, name: 'Nasmyth Wilson tank engines', blurb: 'Two coupled axles and a truck at each end, happy in either direction. Everyone who opens a railroad will buy a few.' },
    { year: 1889, rating: 3.1, name: 'Krauss, Dübs and Baldwin engines', blurb: 'Bavarian ones for Kyushu, Scottish ones for the Tokaido, and Pennsylvanian ones for the Hokkaido coal. No two companies can agree.' },
    { year: 1897, rating: 3.8, name: 'Mikados and Atlantics from Philadelphia', blurb: 'Eight wheels coupled for the Hiroshima hills. The makers have named the type after the Emperor, or after the operetta.' },
    { year: 1911, rating: 4.5, name: 'Superheated express engines', blurb: 'The last to come from abroad, taken to pieces and measured the week they landed.' },
    { year: 1914, rating: 5, name: 'The 8620 and the 9600', blurb: 'Drawn in Tokyo and built in Osaka and Kobe, by the hundred, with the boiler set high over a narrow gauge.' },
    { year: 1923, rating: 5.25, name: 'The D50 Mikado', blurb: 'A thousand tons on three foot six, where the experts had said it could not be done.' },
    { year: 1936, rating: 5.5, name: 'The D51', blurb: 'More than a thousand of one pattern, built by every works in the country.' },
  ],
  cars: [
    { year: 1872, rating: 1.8, name: 'Four-wheeled carriages', blurb: 'Three classes on four wheels. The passengers leave their sandals on the platform and are surprised at Yokohama.' },
    { year: 1880, rating: 2.2, name: 'Six-ton wagons', blurb: 'Oak wagons on English wheels, a hundred bales of rice in each.' },
    { year: 1889, rating: 2.7, name: 'Bogie carriages and lavatories', blurb: 'An official of the Household fell from a train while looking for one, and the Tokaido expresses now have them.' },
    { year: 1899, rating: 3.4, name: 'Dining and sleeping cars', blurb: 'The Sanyo has beds, dinners, red-capped porters and electric light, because it must win its passengers from the steamers.' },
    { year: 1912, rating: 4.2, name: 'Fifteen-ton wagons and express cars', blurb: 'Electric light, a glass observation car, and wagons of one pattern everywhere.' },
    { year: 1925, rating: 5, name: 'Automatic couplers', blurb: 'Every wagon in the country is changed over in a single July.' },
    { year: 1930, rating: 5.5, name: 'Steel cars', blurb: 'Steel sides, and lacquer inside for those who can pay for it.' },
  ],
  shops: [
    { year: 1872, rating: 1.8, name: 'The Shimbashi and Kobe shops', blurb: 'English foremen, Japanese smiths, and a drawing office where one side does the talking.' },
    { year: 1880, rating: 2.2, name: 'Block telegraph and staff working', blurb: 'A brass staff for each stretch of single line. No driver may enter it without the staff in his hand.' },
    { year: 1888, rating: 2.7, name: 'Interlocked signals', blurb: 'Levers in a cabin that cannot be set against each other, first at Shinagawa.' },
    { year: 1893, rating: 3.4, name: 'Engines built at home', blurb: 'The Kobe shops build one from the wheels up, under Mr. Richard Trevithick, whose grandfather built the first one of all.' },
    { year: 1906, rating: 4.2, name: 'Central works and air brakes', blurb: 'Works that can take in any engine in the country, and hand it back in a month.' },
    { year: 1919, rating: 5, name: 'Hump yards and power signals', blurb: 'Yards on a slope at Tabata and Suita, and lamps in place of arms.' },
    { year: 1934, rating: 5.75, name: 'Overhaul in five days', blurb: 'Men with stopwatches have been through the works, and an engine that once took a month is back on Saturday.' },
  ],
};

export const JAPANESE_GROUPS: Record<CraftGroup, string> = {
  enginemen: 'Enginemen', trainmen: 'Conductors and brakemen', stations: 'Station men', shops: 'Workshop men', track: 'Track gangs', office: 'Clerks',
};
export const JAPANESE_BENEFITS = {
  label: { hospital: 'A company doctor and a sick fund', relief: 'A mutual aid fund', ymca: 'Night schools and reading rooms', pension: 'A retirement allowance' },
  text: {
    hospital: 'Doctors on retainer along the line, trained in Tokyo by Germans. Fewer men die of their injuries, and fewer sue.',
    relief: 'Sick pay and a death benefit, the men paying in and the company as much again. A man who takes its benefit is slower to sue.',
    ymca: 'A room with a lamp, newspapers and a teacher of arithmetic at the junctions, in place of the sake shop. Sober men wreck fewer trains.',
    pension: 'A sum of money at the end for men with long service, as the state\'s own officials have. Men stay for it.',
  },
  from: { hospital: 1882, relief: 1891, ymca: 1888, pension: 1890 },
};

export const JAPANESE_CLAIMS = [
  'a porter who lost a hand coupling wagons',
  'a farmer whose ox was killed on the line',
  'a silk dealer whose cocoons were soaked in a siding',
  'a passenger hurt when a carriage left the rails',
  'a widow whose husband was run down on the track, walking home by it as everyone does',
  'a householder whose thatch caught fire from an engine\'s sparks',
  'a village whose paddies the embankment has cut off from their water',
  'forty rickshaw men who used to meet the coach',
];

export const JAPANESE_UP = [
  (r: string) => `The Osaka rice brokers are buying ${r}.`,
  (r: string) => `The Fifteenth National Bank is putting its nobles' money into ${r}.`,
  (r: string) => `Yokohama silk merchants with a good season behind them take a large parcel of ${r}.`,
];
export const JAPANESE_DOWN = [
  (r: string) => `The head of an old family has died in debt, and a parcel of ${r} comes on the market.`,
  (r: string) => `The Kabutocho brokers are unloading ${r}.`,
  (r: string) => `A national bank short of cash sells ${r} at whatever they will fetch.`,
];

export const JAPANESE_FAILED = ['the Ninety-second National Bank', 'a silk house of Yokohama forty years old', 'the Osaka money changers Hiranoya', 'a cotton-yarn dealer of Semba', 'the Hundred and Twenty-sixth National Bank', 'the Maebashi silk bank', 'a rice broker of Dojima who owed everyone'];

export const JAPANESE_FORTUNES: [string, number, string][] = [
  ['million', 1_000_000, 'You are worth a million yen. The brokers of Kabutocho bow a little lower, and a baron\'s wife asks your wife to tea.'],
  ['five-million', 5_000_000, 'Your fortune passes five million yen. Only the Mitsui, the Iwasaki, the Sumitomo and three or four great lords can say as much.'],
  ['twenty-million', 20_000_000, 'Twenty million yen. The papers print your fortune beside the Iwasaki\'s, and temples write to you by every post.'],
];

export const JAPANESE_FIRST = ['Tetsujiro', 'Kihachi', 'Genzaburo', 'Chobei', 'Sahei', 'Ginjiro', 'Denkichi', 'Kumataro', 'Yasubei', 'Rihei', 'Sojiro', 'Kakichi', 'Torakichi', 'Mankichi', 'Eijiro', 'Heizo'];
export const JAPANESE_LAST = ['Itoya', 'Suzukiya', 'Awano', 'Kuramochi', 'Tokushige', 'Nezu', 'Orihara', 'Shimaya', 'Mogi', 'Wakao', 'Negishi', 'Osatake', 'Komuro', 'Kanbara', 'Tsuchiya', 'Yokoi'];
export const JAPANESE_FLOATS = ['Spinning Company', 'Rice and Stock Exchange', 'Marine Products Company', 'Brick and Cement Company', 'Hokkaido Land Company', 'Railway Company'];
export const JAPANESE_ORIGINS = [
  'A rice broker\'s runner from Dojima', 'A samurai who sold his swords, and then his bonds', 'A silk dealer from Joshu', 'A money changer from Kyoto', 'A pawnbroker from Asakusa',
  'A soy brewer\'s third son from Noda', 'An interpreter from the foreign settlement at Yokohama', 'A hotel boy from Kobe who learned English from the sailors', 'A clerk of the First National Bank, who left it at night',
  'A medicine peddler from Toyama', 'A tea exporter from Shizuoka', 'A sake brewer from Nada', 'A former sergeant of the Shinsengumi, or so he says', 'A Nagasaki coal factor',
];
