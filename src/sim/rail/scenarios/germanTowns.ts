import type { City, Freight } from '../types';
import { between } from './southTowns';

// The towns of Germany before there was one: Prussia from the Rhine to the
// Russian border, and the kingdoms, duchies and free cities between. Each
// carries its people, in thousands, for every tenth year from 1840 to 1910,
// rounded from the states' own counts. The Ruhr's villages of 1844 are cities
// by the end of the table.
//
// Vienna, Prague, Warsaw, Basel, Paris, Antwerp and Amsterdam are the far ends
// of other countries' lines. They send and take traffic, and nobody builds to
// them: a foreign railroad arrives from each on its date.

type Extra = Partial<Pick<City, 'port' | 'water' | 'hilly' | 'farBank' | 'ships' | 'draws' | 'industry' | 'edge'>>;
type Census = [number, number, number, number, number, number, number, number];
type Row = [id: string, name: string, state: string, lat: number, lon: number, census: Census, note: string, extra?: Extra];

const SEA: Extra = { port: 'sea' };
/** On the Rhine, the Elbe, the Oder or another river that carries barges. */
const RIVER: Extra = { port: 'river', water: 'river' };
const COAL = (n: number): Extra => ({ industry: 'coal', ships: { coal: n } });

const ROWS: Row[] = [
  // The far ends of other countries' lines.
  ['amsterdam', 'Amsterdam', 'Netherlands', 52.3, 6.0, [211, 224, 243, 264, 317, 408, 511, 567], 'The old money market of Europe and the Dutch port for the Rhine trade, a hundred miles west of the border.', { edge: true, port: 'sea', ships: { merchandise: 180, passengers: 160 }, draws: { grain: 2, coal: 2 } }],
  ['antwerp', 'Antwerp', 'Belgium', 51.1, 5.75, [75, 88, 111, 126, 169, 224, 277, 302], 'Belgium\'s port on the Scheldt, joined to Cologne by the Iron Rhine, which goes round the Dutch and their tolls.', { edge: true, port: 'sea', ships: { merchandise: 220, passengers: 180 }, draws: { grain: 2 } }],
  ['paris', 'Paris', 'France', 48.85, 5.75, [936, 1053, 1696, 1852, 2269, 2448, 2714, 2888], 'The capital of France, two hundred miles west. The French are building a line to Strasbourg.', { edge: true, ships: { merchandise: 220, passengers: 320 }, draws: { livestock: 2 } }],
  ['basel', 'Basel', 'Switzerland', 47.53, 7.6, [24, 27, 38, 44, 60, 69, 109, 132], 'The Swiss city on the Rhine\'s bend, where the French line from Mulhouse and the Baden line will meet, and the way to the Alps begins.', { edge: true, port: 'river', ships: { merchandise: 90, passengers: 140 }, draws: { coal: 2, grain: 2 } }],
  ['prague', 'Prague', 'Austria', 50.09, 14.42, [105, 118, 143, 157, 162, 183, 202, 224], 'The capital of Bohemia. The Austrian state is building toward it from Olmütz, and Saxony means to meet it along the Elbe.', { edge: true, ships: { merchandise: 120, coal: 60, passengers: 180 } }],
  ['vienna', 'Vienna', 'Austria', 48.21, 16.37, [357, 431, 520, 834, 1104, 1365, 1675, 2031], 'The Emperor\'s city. Rothschild\'s Northern Railway runs from it toward Silesia.', { edge: true, port: 'river', ships: { merchandise: 260, passengers: 340 }, draws: { coal: 3, livestock: 2 } }],
  ['warsaw', 'Warsaw', 'Russian Poland', 52.23, 21.01, [140, 164, 161, 266, 383, 455, 684, 781], 'The Czar\'s Polish city. A line from it to the Silesian border is half built and out of money.', { edge: true, port: 'river', ships: { grain: 160, livestock: 80, passengers: 140 } }],

  // Prussia: Berlin and Brandenburg.
  ['berlin', 'Berlin', 'Prussia', 52.52, 13.4, [322, 419, 548, 826, 1122, 1579, 1889, 2071], 'The King of Prussia\'s capital, and the engine shops of Borsig outside the Oranienburg gate. Four railroads end at its walls and none of them touch.', { ...RIVER, ships: { merchandise: 420, passengers: 900 }, draws: { coal: 6, grain: 6, livestock: 5 } }],
  ['potsdam', 'Potsdam', 'Prussia', 52.4, 13.06, [31, 40, 41, 44, 48, 54, 60, 62], 'The King\'s palaces and his Guards. The first railroad in Prussia runs here from Berlin.', { ships: { passengers: 220 } }],
  ['brandenburg', 'Brandenburg', 'Prussia', 52.41, 12.55, [14, 18, 23, 26, 29, 38, 49, 54], 'Cloth weavers on the Havel, on the road to Magdeburg.', { ...RIVER }],
  ['frankfurt-oder', 'Frankfurt on the Oder', 'Prussia', 52.34, 14.55, [26, 30, 36, 43, 51, 56, 62, 68], 'A fair town on the Oder, where the railroad from Berlin stops and Silesia begins.', { ...RIVER }],
  ['kustrin', 'Küstrin', 'Prussia', 52.59, 14.65, [8, 9, 10, 10, 14, 17, 17, 18], 'A fortress where the Warthe meets the Oder.', { ...RIVER }],
  ['landsberg', 'Landsberg', 'Prussia', 52.73, 15.24, [11, 13, 16, 18, 23, 28, 34, 39], 'A grain and wool town on the Warthe.', { ...RIVER }],
  ['cottbus', 'Cottbus', 'Prussia', 51.76, 14.33, [8, 9, 11, 19, 26, 35, 39, 48], 'Cloth, on the upper Spree. The first horse tramway in Prussia carries its goods to the river.'],
  ['guben', 'Guben', 'Prussia', 51.95, 14.72, [9, 12, 15, 21, 26, 29, 33, 39], 'Cloth and hats on the Neisse, on the road to Silesia.'],
  ['wittenberge', 'Wittenberge', 'Prussia', 53.0, 11.75, [2, 4, 6, 8, 10, 13, 16, 21], 'A river customs post on the Elbe, where the Hamburg road and the Magdeburg road could meet.', { ...RIVER }],
  // Prussian Saxony.
  ['magdeburg', 'Magdeburg', 'Prussia', 52.13, 11.63, [51, 72, 86, 115, 137, 202, 230, 280], 'The great fortress on the Elbe. Its sugar and chicory merchants have built two railroads out of it and are building a third.', { ...RIVER, ships: { merchandise: 160, grain: 80, passengers: 260 } }],
  ['halberstadt', 'Halberstadt', 'Prussia', 51.9, 11.05, [16, 20, 23, 25, 31, 37, 43, 46], 'A cathedral town at the foot of the Harz, in the sugar beet country.'],
  ['halle', 'Halle', 'Prussia', 51.48, 11.97, [28, 34, 43, 53, 71, 101, 157, 181], 'A university and salt town where the roads from Berlin, Magdeburg, Leipzig and Thuringia cross.', { ships: { merchandise: 60, grain: 60, coal: 40, passengers: 160 } }],
  ['wittenberg', 'Wittenberg', 'Prussia', 51.87, 12.65, [9, 11, 11, 12, 14, 14, 18, 22], 'Luther\'s town, where the Berlin road crosses the Elbe.', { ...RIVER }],
  ['stendal', 'Stendal', 'Prussia', 52.61, 11.86, [6, 7, 8, 10, 14, 18, 22, 27], 'The market of the Altmark.'],
  ['erfurt', 'Erfurt', 'Prussia', 50.98, 11.03, [25, 32, 37, 44, 53, 72, 85, 111], 'A Prussian fortress in the middle of the Thuringian duchies, with seedsmen and shoemakers.', { ships: { merchandise: 40, grain: 40, passengers: 130 } }],
  ['nordhausen', 'Nordhausen', 'Prussia', 51.5, 10.79, [12, 14, 17, 21, 26, 27, 29, 33], 'Corn brandy and chewing tobacco, under the south side of the Harz.', { hilly: true }],
  // Pomerania.
  ['stettin', 'Stettin', 'Prussia', 53.43, 14.55, [36, 48, 64, 76, 92, 116, 211, 236], 'Berlin\'s seaport, sixty miles from the sea at the mouth of the Oder.', { port: 'sea', water: 'river', ships: { merchandise: 160, grain: 120, passengers: 220 }, draws: { grain: 2, coal: 1.5 } }],
  ['stargard', 'Stargard', 'Prussia', 53.34, 15.05, [10, 12, 15, 18, 22, 24, 27, 27], 'The market of the Pomeranian wheat country.'],
  ['koslin', 'Köslin', 'Prussia', 54.19, 16.18, [8, 9, 11, 13, 17, 18, 20, 23], 'A government town in back Pomerania, among the Junkers\' estates.'],
  ['kolberg', 'Kolberg', 'Prussia', 54.18, 15.58, [7, 9, 11, 13, 16, 17, 20, 25], 'A small fortress port that held out against Napoleon.', SEA],
  ['stolp', 'Stolp', 'Prussia', 54.46, 17.03, [8, 10, 12, 16, 21, 24, 27, 34], 'Amber workers and grain dealers, a long way from anywhere.'],
  ['stralsund', 'Stralsund', 'Prussia', 54.31, 13.09, [16, 19, 24, 27, 30, 28, 31, 34], 'An old Hanse port behind the island of Rügen, Swedish until 1815.', SEA],
  // Posen and West Prussia.
  ['posen', 'Posen', 'Prussia', 52.41, 16.93, [36, 44, 51, 56, 66, 70, 117, 157], 'A Polish city with a German garrison and new forts, in the best rye country of the kingdom.', { ...RIVER, ships: { grain: 90, livestock: 50, passengers: 170 } }],
  ['kreuz', 'Kreuz', 'Prussia', 52.88, 16.0, [0.2, 0.3, 0.9, 1.4, 2.2, 3, 4, 5], 'Heath and pine woods on the Netze, where the surveyors for the Eastern Railway have marked a crossing.'],
  ['bromberg', 'Bromberg', 'Prussia', 53.12, 18.0, [9, 13, 22, 28, 34, 41, 52, 58], 'Frederick the Great\'s canal joins the Vistula and the Oder here, and timber rafts go through by the thousand.', { ...RIVER, industry: 'lumber' }],
  ['thorn', 'Thorn', 'Prussia', 53.01, 18.6, [10, 12, 15, 17, 21, 27, 30, 46], 'Copernicus\'s town, a fortress on the Vistula near the Russian frontier.', { ...RIVER }],
  ['graudenz', 'Graudenz', 'Prussia', 53.48, 18.75, [7, 9, 12, 15, 17, 20, 33, 40], 'A citadel above the Vistula.', { ...RIVER }],
  ['dirschau', 'Dirschau', 'Prussia', 54.09, 18.78, [2, 4, 6, 8, 11, 12, 13, 16], 'A ferry over the Vistula, half a mile wide here. The King wants a bridge.', { ...RIVER }],
  ['danzig', 'Danzig', 'Prussia', 54.35, 18.65, [63, 64, 83, 89, 109, 120, 141, 170], 'The old grain port of Poland at the mouth of the Vistula. Its granaries feed England when England is hungry.', { port: 'sea', water: 'river', ships: { grain: 160, merchandise: 90, passengers: 200 }, draws: { grain: 4 } }],
  ['marienburg', 'Marienburg', 'Prussia', 54.03, 19.03, [6, 7, 8, 8, 9, 10, 11, 14], 'The Teutonic Knights\' castle on the Nogat, in ruins and being mended.', { ...RIVER }],
  ['elbing', 'Elbing', 'Prussia', 54.16, 19.4, [20, 22, 25, 31, 36, 42, 53, 59], 'A port on the Haff, where Ferdinand Schichau has opened an engine works.', SEA],
  // East Prussia.
  ['konigsberg', 'Königsberg', 'Prussia', 54.71, 20.51, [70, 76, 95, 112, 141, 162, 189, 246], 'Kant\'s city and the coronation town of the Prussian kings, three days from Berlin by the mail coach.', { port: 'sea', ships: { grain: 170, merchandise: 90, livestock: 40, passengers: 240 }, draws: { grain: 3 } }],
  ['insterburg', 'Insterburg', 'Prussia', 54.63, 21.81, [9, 10, 12, 14, 18, 22, 28, 32], 'Horse country, with the royal stud at Trakehnen close by.', { ships: { livestock: 40 } }],
  ['tilsit', 'Tilsit', 'Prussia', 55.08, 21.89, [12, 14, 16, 20, 21, 25, 35, 39], 'Napoleon and the Czar met on a raft here. Cheese, timber and smuggling.', { ...RIVER }],
  ['eydtkuhnen', 'Eydtkuhnen', 'Prussia', 54.64, 22.7, [0.2, 0.2, 1, 3, 3.2, 3.7, 4, 6], 'The last village in Prussia. The Russian customs house is across the stream.', { ships: { grain: 40 }, draws: { merchandise: 3 } }],
  ['osterode', 'Osterode', 'Prussia', 53.7, 19.96, [3, 3.5, 4, 5.5, 8, 11, 14, 15], 'A lake town in the Oberland, where the Elbing canal will carry boats over the hills on rails.', { industry: 'lumber' }],
  ['rastenburg', 'Rastenburg', 'Prussia', 54.08, 21.38, [5, 5.5, 6, 7, 8, 10, 12, 13], 'A market and a garrison at the edge of the Masurian lakes.', { ships: { grain: 30, livestock: 20 } }],
  ['lyck', 'Lyck', 'Prussia', 53.83, 22.36, [3.5, 4, 5, 7, 9.5, 11, 12, 13], 'The chief town of Masuria, on a lake by the Polish frontier.', { ships: { livestock: 20 } }],
  ['allenstein', 'Allenstein', 'Prussia', 53.78, 20.48, [3, 4, 5, 6, 8, 19, 24, 33], 'Lakes and forests, and a bishop\'s castle.', { industry: 'lumber' }],
  // Silesia.
  ['breslau', 'Breslau', 'Prussia', 51.11, 17.03, [98, 111, 146, 208, 273, 335, 423, 512], 'The second city of Prussia, with the wool fair, the linen trade and the Silesian magnates\' town houses.', { ...RIVER, ships: { merchandise: 240, grain: 90, passengers: 420 }, draws: { coal: 2, grain: 2, livestock: 2 } }],
  ['liegnitz', 'Liegnitz', 'Prussia', 51.21, 16.16, [12, 15, 19, 23, 37, 47, 55, 67], 'Cloth and vegetables, on the road from Berlin to Breslau.'],
  ['glogau', 'Glogau', 'Prussia', 51.66, 16.09, [14, 15, 17, 18, 19, 20, 22, 25], 'A cramped fortress on the Oder.', { ...RIVER }],
  ['gorlitz', 'Görlitz', 'Prussia', 51.15, 14.99, [15, 19, 28, 42, 50, 62, 81, 86], 'Cloth, on the Neisse, where the road from Saxony would come in.', { ships: { merchandise: 50 } }],
  ['hirschberg', 'Hirschberg', 'Prussia', 50.9, 15.73, [7, 7, 8, 11, 15, 16, 18, 20], 'Linen, under the Giant Mountains. The hand weavers near here are starving.', { hilly: true }],
  ['waldenburg', 'Waldenburg', 'Prussia', 50.77, 16.28, [2.5, 4, 7, 11, 13, 14, 15, 20], 'The Lower Silesian coal field, in the hills behind Schweidnitz.', { hilly: true, ...COAL(260) }],
  ['schweidnitz', 'Schweidnitz', 'Prussia', 50.84, 16.49, [9, 11, 13, 17, 22, 25, 28, 31], 'A fortress and a beer once famous over half Europe.'],
  ['brieg', 'Brieg', 'Prussia', 50.86, 17.47, [9, 11, 12, 15, 17, 20, 25, 29], 'The first town the Upper Silesian road reached out of Breslau.', { ...RIVER }],
  ['neisse', 'Neisse', 'Prussia', 50.47, 17.33, [12, 14, 18, 20, 20, 22, 24, 26], 'The fortress that guards the mountain passes from Austria.'],
  ['oppeln', 'Oppeln', 'Prussia', 50.67, 17.93, [7, 8, 9, 12, 15, 19, 30, 34], 'Where the Upper Silesian road stands in 1844, with lime and forest beyond.', { ...RIVER }],
  ['gleiwitz', 'Gleiwitz', 'Prussia', 50.29, 18.67, [7, 9, 11, 14, 15, 20, 52, 67], 'The royal iron foundry, where the first coke furnace on the Continent was lit in 1796.', { industry: 'iron', ships: { coal: 200, merchandise: 60 } }],
  ['beuthen', 'Beuthen', 'Prussia', 50.35, 18.92, [5, 7, 10, 16, 23, 37, 51, 68], 'Coal and zinc on the estates of the Henckels and the Schaffgotsches.', COAL(320)],
  ['kattowitz', 'Kattowitz', 'Prussia', 50.27, 18.98, [2.7, 6, 14, 27, 40, 52, 90, 116], 'A village with a manor, a forge and coal a few feet down, three miles from Russian Poland. The King\'s ironworks at Königshütte and the pits beside it are just up the road.', { industry: 'coal', ships: { coal: 540, merchandise: 60 } }],
  ['ratibor', 'Ratibor', 'Prussia', 50.09, 18.22, [6, 9, 11, 15, 19, 21, 25, 38], 'The last town on the Oder before Austria. A line from Kosel would meet the Vienna road near here.', { ...RIVER }],
  // Westphalia.
  ['munster', 'Münster', 'Prussia', 51.96, 7.63, [21, 23, 26, 25, 40, 49, 64, 90], 'The bishop\'s city, Catholic, landed and not fond of Berlin.', { ships: { livestock: 40, passengers: 100 } }],
  ['hamm', 'Hamm', 'Prussia', 51.68, 7.82, [6, 7, 12, 17, 21, 25, 31, 44], 'A wire-drawing town on the Lippe, where lines from Münster and Paderborn could meet the Minden road.'],
  ['dortmund', 'Dortmund', 'Prussia', 51.51, 7.47, [7, 11, 23, 44, 67, 90, 143, 214], 'A free city once, now a farm town of seven thousand behind broken walls. There is coal under it.', { industry: 'coal', ships: { coal: 280, merchandise: 30, passengers: 60 } }],
  ['bochum', 'Bochum', 'Prussia', 51.48, 7.22, [4, 5, 10, 21, 33, 47, 66, 137], 'A cow town with a steel crucible in it. Jacob Mayer has just set up here.', { industry: 'coal', ships: { coal: 240, merchandise: 20 } }],
  ['hagen', 'Hagen', 'Prussia', 51.36, 7.47, [5, 6, 9, 13, 26, 35, 51, 89], 'Hammer mills and blades along the streams of the Mark. Friedrich Harkort builds engines at Wetter, down the road.', { hilly: true, industry: 'iron', ships: { merchandise: 60, passengers: 50 } }],
  ['bielefeld', 'Bielefeld', 'Prussia', 52.02, 8.53, [6, 10, 13, 22, 31, 40, 63, 78], 'The best linen in Germany, and spun by hand, which cannot last.', { ships: { merchandise: 50 } }],
  ['minden', 'Minden', 'Prussia', 52.29, 8.92, [8, 11, 14, 17, 18, 20, 24, 26], 'The fortress on the Weser at the edge of Hanover, where Prussia stops and the Minden road will too.', { ...RIVER }],
  ['paderborn', 'Paderborn', 'Prussia', 51.72, 8.75, [8, 10, 11, 13, 15, 18, 23, 29], 'A cathedral town on the way over the Egge hills to Kassel.', { hilly: true }],
  ['siegen', 'Siegen', 'Prussia', 50.87, 8.02, [5, 6, 8, 11, 15, 18, 22, 27], 'Spathic iron ore, the best in the west, up a valley no wagon likes. The Ruhr wants it.', { hilly: true, industry: 'iron', ships: { coal: 120, merchandise: 30 } }],
  // The Rhine Province.
  ['cologne', 'Cologne', 'Prussia', 50.94, 6.96, [70, 97, 121, 129, 145, 282, 373, 517], 'The great city of the Rhine, with half a cathedral and all the bankers. The King laid a stone in 1842 to finish the one, and Schaaffhausen and Oppenheim will lend on the other.', { ...RIVER, ships: { merchandise: 280, passengers: 460 }, draws: { coal: 2, grain: 2, merchandise: 1 } }],
  ['aachen', 'Aachen', 'Prussia', 50.78, 6.08, [43, 51, 60, 74, 86, 103, 135, 156], 'Charlemagne\'s capital, with needles, cloth, hot springs and David Hansemann\'s insurance office.', { hilly: true, industry: 'coal', ships: { merchandise: 90, coal: 120, passengers: 220 } }],
  ['bonn', 'Bonn', 'Prussia', 50.73, 7.1, [14, 18, 20, 26, 31, 40, 51, 88], 'The university, Beethoven, and English families on the steamers.', { ...RIVER, ships: { passengers: 130 } }],
  ['koblenz', 'Koblenz', 'Prussia', 50.36, 7.6, [21, 24, 28, 28, 31, 33, 45, 56], 'Where the Moselle meets the Rhine under the guns of Ehrenbreitstein.', { ...RIVER, ships: { passengers: 110 } }],
  ['trier', 'Trier', 'Prussia', 49.76, 6.64, [15, 19, 21, 22, 24, 36, 43, 49], 'The Roman city on the Moselle, and a poor one now. Half a million pilgrims come this year to see the Holy Coat.', { ...RIVER, hilly: true }],
  ['saarbrucken', 'Saarbrücken', 'Prussia', 49.24, 7.0, [9, 11, 15, 20, 24, 32, 41, 105], 'With St. Johann over the bridge. The King\'s own coal mines, the Stumms\' iron, and France two miles off.', { ...COAL(380) }],
  ['dusseldorf', 'Düsseldorf', 'Prussia', 51.23, 6.78, [24, 27, 41, 69, 95, 145, 214, 359], 'Painters, pensioners and gardens on the Rhine, and a railroad up to the mills of the Wupper.', { ...RIVER, ships: { merchandise: 60, passengers: 200 } }],
  ['elberfeld', 'Elberfeld', 'Prussia', 51.26, 7.15, [70, 84, 105, 146, 190, 242, 299, 339], 'With Barmen, the German Manchester, twelve miles of dye works, chapels and mills in one valley.', { hilly: true, ships: { merchandise: 240, passengers: 300 }, draws: { coal: 4 } }],
  ['krefeld', 'Krefeld', 'Prussia', 51.33, 6.56, [26, 36, 51, 57, 74, 105, 107, 129], 'Silk and velvet, made by Mennonite houses with looms in every cottage.', { ships: { merchandise: 90 } }],
  ['gladbach', 'Gladbach', 'Prussia', 51.19, 6.43, [3, 4, 13, 27, 37, 50, 58, 66], 'A cotton village on the left bank that means to be a city.', { industry: 'mills', ships: { merchandise: 50 } }],
  ['duisburg', 'Duisburg', 'Prussia', 51.43, 6.76, [7.3, 10, 17, 42, 58, 84, 135, 319], 'With Ruhrort across the Ruhr\'s mouth, where the coal boats load for Holland and Mainz, and the Good Hope ironworks out on the heath at Oberhausen.', { ...RIVER, industry: 'iron', ships: { coal: 320, merchandise: 120, passengers: 60 }, draws: { coal: 3 } }],
  ['essen', 'Essen', 'Prussia', 51.46, 7.01, [7.8, 9.9, 23, 60, 72, 107, 156, 465], 'An abbey town of seven thousand. Alfred Krupp has a crucible works here with about a hundred men and more debts than orders. North of it, at Gelsenkirchen on the Emscher, the coal lies deep under the marl and nobody has reached it.', { industry: 'coal', ships: { coal: 360, merchandise: 40, passengers: 60 } }],
  ['wesel', 'Wesel', 'Prussia', 51.66, 6.62, [11, 13, 13, 19, 20, 21, 23, 24], 'The fortress at the Lippe\'s mouth, last before Holland.', { ...RIVER }],

  // Saxony.
  ['leipzig', 'Leipzig', 'Saxony', 51.34, 12.38, [50, 63, 78, 107, 149, 295, 456, 590], 'The fairs, the book trade and the richest merchants in middle Germany. Friedrich List talked them into the first long railroad in the country.', { ships: { merchandise: 340, passengers: 480 }, draws: { merchandise: 3, coal: 2 } }],
  ['dresden', 'Dresden', 'Saxony', 51.05, 13.74, [82, 97, 128, 177, 221, 276, 396, 548], 'The Saxon King\'s capital on the Elbe, with the pictures, the opera and Kapellmeister Wagner.', { ...RIVER, ships: { merchandise: 160, passengers: 460 }, draws: { coal: 2 } }],
  ['riesa', 'Riesa', 'Saxony', 51.31, 13.3, [2, 3, 5, 6, 7, 11, 14, 15], 'Where the Leipzig line crosses the Elbe, on the first railroad bridge over it.', { ...RIVER }],
  ['chemnitz', 'Chemnitz', 'Saxony', 50.83, 12.92, [23, 31, 45, 68, 95, 139, 207, 288], 'Stockings, calico and machine shops. The Saxon Manchester, and it has no railroad.', { hilly: true, industry: 'mills', ships: { merchandise: 160, passengers: 170 }, draws: { coal: 3 } }],
  ['zwickau', 'Zwickau', 'Saxony', 50.72, 12.5, [9, 13, 20, 27, 35, 44, 56, 74], 'The coal of Saxony, and Robert Schumann\'s birthplace.', { ...COAL(340) }],
  ['plauen', 'Plauen', 'Saxony', 50.5, 12.13, [10, 12, 16, 23, 35, 47, 74, 121], 'Muslin and lace in the Vogtland hills. The Göltzsch valley, which any line to Bavaria must cross, is two hundred and sixty feet deep.', { hilly: true, ships: { merchandise: 50 } }],
  ['freiberg', 'Freiberg', 'Saxony', 50.92, 13.34, [12, 15, 18, 21, 25, 29, 30, 36], 'Silver mines and the oldest mining school in the world.', { hilly: true }],
  ['bautzen', 'Bautzen', 'Saxony', 51.18, 14.42, [9, 11, 12, 14, 17, 21, 26, 33], 'The chief town of the Saxon Wends, on the way from Dresden to Silesia.'],

  // The Thuringian duchies.
  ['weimar', 'Weimar', 'Thuringian states', 50.98, 11.33, [11, 13, 14, 16, 20, 25, 28, 35], 'Goethe is twelve years dead, and Liszt has come to conduct for the Grand Duke.', { ships: { passengers: 70 } }],
  ['gotha', 'Gotha', 'Thuringian states', 50.95, 10.71, [14, 15, 16, 20, 27, 29, 35, 40], 'The Duke\'s town, home of the Almanach, the life office and the maps of Justus Perthes.'],
  ['eisenach', 'Eisenach', 'Thuringian states', 50.98, 10.32, [10, 11, 12, 14, 18, 21, 31, 38], 'Under the Wartburg, where the Thuringian road would come out of the hills toward Hesse.', { hilly: true }],
  ['gera', 'Gera', 'Thuringian states', 50.88, 12.08, [11, 12, 15, 18, 27, 40, 46, 49], 'Woolens, in the lands of the princes Reuss, who are all named Heinrich.', { industry: 'mills', ships: { merchandise: 40 } }],
  ['coburg', 'Coburg', 'Thuringian states', 50.26, 10.96, [9, 10, 11, 12, 16, 17, 20, 24], 'Prince Albert\'s home, on the south side of the Thuringian forest.', { hilly: true }],

  // Anhalt and Brunswick.
  ['dessau', 'Dessau', 'Anhalt', 51.83, 12.24, [11, 14, 16, 17, 23, 34, 51, 57], 'The Duke of Anhalt\'s town near the Elbe, on the road from Berlin to Leipzig.'],
  ['kothen', 'Köthen', 'Anhalt', 51.75, 11.97, [7, 9, 11, 13, 16, 18, 22, 23], 'The first railroad junction in Germany, where the Berlin road meets the Magdeburg and Leipzig. It also has a casino.', { ships: { grain: 40 } }],
  ['brunswick', 'Brunswick', 'Brunswick', 52.27, 10.52, [37, 39, 45, 58, 75, 101, 128, 144], 'The Duke\'s city, whose government laid the first state railroad in Germany in 1838.', { ships: { merchandise: 70, grain: 50, passengers: 190 } }],

  // Hanover.
  ['hanover', 'Hanover', 'Hanover', 52.37, 9.73, [33, 43, 71, 88, 123, 164, 236, 302], 'King Ernest Augustus, who is Victoria\'s uncle, says he wants no railroad on which every cobbler can travel as fast as he does. He is building them anyway.', { ships: { merchandise: 90, passengers: 260 }, draws: { coal: 2 } }],
  ['celle', 'Celle', 'Hanover', 52.62, 10.08, [10, 12, 14, 16, 19, 19, 20, 23], 'The high court and the stud, on the heath road to Harburg.'],
  ['luneburg', 'Lüneburg', 'Hanover', 53.25, 10.41, [12, 13, 14, 16, 19, 21, 25, 28], 'Salt, for eight hundred years.', { industry: 'salt' }],
  ['harburg', 'Harburg', 'Hanover', 53.46, 9.98, [5, 5, 10, 16, 19, 35, 49, 67], 'Hanover\'s port on the south arm of the Elbe, across from Hamburg and jealous of it.', { port: 'sea', water: 'river', farBank: 'Lower Elbe' }],
  ['hildesheim', 'Hildesheim', 'Hanover', 52.15, 9.95, [14, 15, 17, 21, 26, 33, 43, 50], 'A town of carved timber and old churches.'],
  ['gottingen', 'Göttingen', 'Hanover', 51.53, 9.93, [10, 11, 12, 16, 20, 24, 30, 37], 'Gauss and Weber strung the first telegraph over its roofs in 1833. The King has since dismissed seven professors.', { hilly: true }],
  ['osnabruck', 'Osnabrück', 'Hanover', 52.28, 8.05, [11, 13, 16, 23, 33, 40, 51, 66], 'Linen and coal in the west of the kingdom.', { ships: { merchandise: 30, coal: 40 } }],
  ['emden', 'Emden', 'Hanover', 53.37, 7.21, [12, 12, 12, 13, 14, 14, 16, 24], 'An old herring port on the Ems that has been waiting for trade since the Dutch wars.', SEA],

  // Oldenburg and the free cities.
  ['oldenburg', 'Oldenburg', 'Oldenburg', 53.14, 8.21, [8, 9, 12, 15, 20, 23, 27, 31], 'The Grand Duke\'s town, among the marsh cattle.', { ships: { livestock: 60 } }],
  ['bremen', 'Bremen', 'Bremen', 53.08, 8.8, [43, 55, 67, 83, 112, 126, 163, 247], 'The free city on the Weser. Tobacco comes in and emigrants go out, forty thousand of them in a good year.', { port: 'sea', water: 'river', ships: { merchandise: 180, passengers: 260 }, draws: { grain: 1.5, passengers: 2 } }],
  ['bremerhaven', 'Bremerhaven', 'Bremen', 53.55, 8.58, [2, 4, 7, 11, 14, 16, 20, 24], 'Bremen bought this mud flat from Hanover in 1827 because the Weser was silting up. The big ships lie here.', { ...SEA, draws: { passengers: 2 } }],
  ['hamburg', 'Hamburg', 'Hamburg', 53.55, 9.99, [160, 190, 240, 308, 412, 569, 706, 931], 'The first port of Germany and its own master. A third of it burned in May 1842, and it is rebuilding in the Italian style.', { port: 'sea', water: 'river', ships: { merchandise: 620, passengers: 620 }, draws: { grain: 4, livestock: 4, coal: 2, passengers: 1.5 } }],
  ['lubeck', 'Lübeck', 'Lübeck', 53.87, 10.69, [26, 26, 31, 40, 51, 64, 82, 99], 'The queen of the old Hanse. The King of Denmark owns the land all round it and will let no railroad through.', { port: 'sea', ships: { merchandise: 70, passengers: 130 } }],

  // Holstein and Schleswig, under the Danish crown.
  ['altona', 'Altona', 'Holstein', 53.56, 9.92, [28, 32, 46, 74, 91, 143, 162, 173], 'The King of Denmark\'s second city, built up against the walls of Hamburg to take its trade.', { port: 'sea', water: 'river', ships: { merchandise: 100, passengers: 180 } }],
  ['kiel', 'Kiel', 'Holstein', 54.32, 10.14, [12, 16, 17, 32, 44, 69, 108, 212], 'A university on the finest harbor in the Baltic. The Copenhagen steamers lie here.', { ...SEA, ships: { passengers: 90, grain: 30 } }],
  ['rendsburg', 'Rendsburg', 'Holstein', 54.3, 9.66, [8, 10, 10, 12, 12, 13, 15, 17], 'The fortress on the Eider, where Holstein ends and Schleswig begins.'],
  ['flensburg', 'Flensburg', 'Holstein', 54.79, 9.43, [13, 16, 20, 22, 31, 37, 49, 61], 'Rum and shipping, Danish and German by turns.', SEA],

  // Mecklenburg.
  ['schwerin', 'Schwerin', 'Mecklenburg', 53.63, 11.41, [16, 20, 23, 27, 30, 34, 39, 42], 'The Grand Duke is pulling down his palace on the lake to build a larger one.'],
  ['rostock', 'Rostock', 'Mecklenburg', 54.09, 12.13, [19, 22, 26, 31, 37, 44, 55, 65], 'The largest merchant fleet in the Baltic, and wheat to fill it.', { ...SEA, ships: { grain: 80 } }],
  ['neubrandenburg', 'Neubrandenburg', 'Mecklenburg', 53.56, 13.26, [6.5, 7, 7.5, 8, 9, 9.8, 11, 12], 'The walled market of Mecklenburg-Strelitz, with its four gates, on the road from Berlin to the Baltic.', { ships: { grain: 30 } }],
  ['wismar', 'Wismar', 'Mecklenburg', 53.89, 11.46, [10, 12, 13, 14, 16, 17, 20, 24], 'A port Sweden pawned to Mecklenburg in 1803 for a hundred years.', SEA],

  // The Hesses, Nassau and Frankfurt.
  ['kassel', 'Kassel', 'Hesse-Kassel', 51.32, 9.5, [32, 36, 40, 47, 58, 72, 106, 153], 'The Elector\'s capital, in the way of every line from Frankfurt to the north. Henschel builds engines here.', { hilly: true, ships: { merchandise: 50, passengers: 150 } }],
  ['marburg', 'Marburg', 'Hesse-Kassel', 50.81, 8.77, [7, 8, 8, 9, 11, 15, 17, 22], 'A university on a hill above the Lahn.', { hilly: true }],
  ['fulda', 'Fulda', 'Hesse-Kassel', 50.55, 9.68, [9, 9, 9, 10, 12, 13, 17, 22], 'St. Boniface\'s abbey, in the poor hills of the Rhön.', { hilly: true }],
  ['hanau', 'Hanau', 'Hesse-Kassel', 50.13, 8.92, [15, 15, 17, 20, 23, 25, 30, 37], 'Goldsmiths, up the Main from Frankfurt.', { ...RIVER }],
  ['frankfurt', 'Frankfurt', 'Frankfurt', 50.11, 8.68, [66, 71, 93, 114, 166, 215, 339, 491], 'The free city on the Main, where the German Confederation sits and the Rothschilds live. More state bonds are sold here than anywhere on the Continent but Paris. Offenbach\'s leather and carriage shops are just up the river.', { ...RIVER, ships: { merchandise: 285, passengers: 480 }, draws: { merchandise: 1, coal: 2, grain: 2 } }],
  ['darmstadt', 'Darmstadt', 'Hesse-Darmstadt', 49.87, 8.65, [25, 29, 29, 39, 48, 56, 72, 87], 'The Grand Duke\'s drill hall and Professor Liebig\'s birthplace.', { ships: { passengers: 140 } }],
  ['mainz', 'Mainz', 'Hesse-Darmstadt', 50.0, 8.26, [34, 37, 42, 54, 61, 72, 84, 110], 'The fortress of the Confederation, held by Austrians and Prussians together. Its boatmen fear the railroad.', { ...RIVER, farBank: 'Rhine', ships: { merchandise: 90, grain: 50, passengers: 200 } }],
  ['worms', 'Worms', 'Hesse-Darmstadt', 49.63, 8.36, [8, 9, 11, 15, 19, 25, 41, 47], 'Where Luther stood. Vineyards and leather.', { ...RIVER, farBank: 'Rhine' }],
  ['giessen', 'Giessen', 'Hesse-Darmstadt', 50.58, 8.67, [7, 9, 10, 12, 17, 21, 25, 31], 'Liebig\'s laboratory, where half the chemists of Europe have washed bottles.'],
  ['wiesbaden', 'Wiesbaden', 'Nassau', 50.08, 8.24, [11, 14, 20, 35, 50, 65, 86, 109], 'The Duke of Nassau\'s spa and roulette tables. The Taunus road brings the gamblers.', { ships: { passengers: 170 } }],

  // Bavaria.
  ['munich', 'Munich', 'Bavaria', 48.14, 11.58, [96, 110, 148, 169, 230, 349, 500, 596], 'King Ludwig is building an Athens here, and the beer pays for it. Maffei builds engines in the Hirschau.', { ships: { merchandise: 120, passengers: 420 }, draws: { grain: 4, livestock: 3, coal: 2 } }],
  ['augsburg', 'Augsburg', 'Bavaria', 48.37, 10.9, [36, 39, 45, 51, 61, 76, 89, 123], 'The Fuggers\' city, with new cotton mills on its old canals.', { industry: 'mills', ships: { merchandise: 100, passengers: 200 } }],
  ['nuremberg', 'Nuremberg', 'Bavaria', 49.45, 11.08, [47, 54, 63, 83, 100, 143, 261, 333], 'Toys, pencils and hops. The first steam railroad in Germany has run from here to Fürth since December 1835.', { ships: { merchandise: 150, passengers: 260 }, draws: { coal: 2 } }],
  ['furth', 'Fürth', 'Bavaria', 49.48, 10.99, [15, 17, 19, 25, 31, 43, 54, 67], 'Mirrors and gold leaf, four miles from Nuremberg by the oldest steam railroad in Germany.', { ships: { merchandise: 40, passengers: 180 } }],
  ['bamberg', 'Bamberg', 'Bavaria', 49.89, 10.89, [21, 21, 23, 26, 30, 36, 42, 48], 'A bishop\'s town on seven hills, where the King\'s canal from the Danube meets the Main.', { ...RIVER }],
  ['bayreuth', 'Bayreuth', 'Bavaria', 49.95, 11.58, [16, 18, 19, 20, 22, 24, 29, 35], 'A margrave\'s old capital in Upper Franconia, off the line of everything.', { hilly: true }],
  ['hof', 'Hof', 'Bavaria', 50.31, 11.92, [8, 10, 12, 16, 21, 25, 33, 41], 'The corner where Bavaria, Saxony and Bohemia meet. The King\'s north line aims here.', { hilly: true, industry: 'mills' }],
  ['wurzburg', 'Würzburg', 'Bavaria', 49.79, 9.95, [27, 30, 36, 40, 51, 61, 75, 84], 'Wine and prince-bishops on the Main.', { ...RIVER, ships: { passengers: 130 } }],
  ['schweinfurt', 'Schweinfurt', 'Bavaria', 50.05, 10.23, [7, 8, 9, 10, 12, 13, 15, 22], 'White lead and dye works on the Main.', { ...RIVER }],
  ['aschaffenburg', 'Aschaffenburg', 'Bavaria', 49.98, 9.15, [9, 10, 11, 11, 12, 14, 18, 30], 'Paper, and the Spessart forest behind it.', { ...RIVER, hilly: true }],
  ['regensburg', 'Regensburg', 'Bavaria', 49.02, 12.1, [22, 25, 28, 29, 34, 38, 45, 53], 'The Danube steamers and the Princes of Thurn and Taxis, who carry the mails of half Germany.', { ...RIVER, ships: { grain: 60, passengers: 110 } }],
  ['ingolstadt', 'Ingolstadt', 'Bavaria', 48.76, 11.42, [9, 13, 16, 14, 15, 18, 22, 24], 'King Ludwig\'s new fortress on the Danube.', { ...RIVER }],
  ['landshut', 'Landshut', 'Bavaria', 48.54, 12.15, [9, 11, 12, 14, 17, 19, 22, 25], 'The market of the Lower Bavarian corn country.', { ships: { grain: 60, livestock: 30 } }],
  ['passau', 'Passau', 'Bavaria', 48.57, 13.45, [11, 11, 13, 13, 15, 17, 18, 21], 'Three rivers meet here, and Austria begins.', { ...RIVER, hilly: true }],
  ['rosenheim', 'Rosenheim', 'Bavaria', 47.86, 12.12, [3, 3, 5, 6, 9, 10, 14, 16], 'Salt from Reichenhall comes down a wooden pipe to be boiled here.', { industry: 'salt' }],
  ['kempten', 'Kempten', 'Bavaria', 47.73, 10.31, [7, 8, 10, 11, 14, 16, 19, 21], 'Cheese and cotton in the Allgäu, under the Alps.', { hilly: true, ships: { livestock: 50 } }],
  ['lindau', 'Lindau', 'Bavaria', 47.55, 9.69, [3, 4, 4, 5, 5, 5, 6, 7], 'Bavaria\'s one harbor on Lake Constance, on an island.', { port: 'lake', hilly: true }],
  // The Bavarian Palatinate, west of the Rhine.
  ['ludwigshafen', 'Ludwigshafen', 'Bavaria', 49.48, 8.43, [0.2, 0.9, 2.5, 8, 15, 33, 62, 83], 'A landing and a few warehouses across from Mannheim, bought by the Bavarian state last year and named for the King.', { ...RIVER, farBank: 'Rhine' }],
  ['kaiserslautern', 'Kaiserslautern', 'Bavaria', 49.44, 7.77, [8, 10, 12, 18, 26, 37, 48, 55], 'Barbarossa\'s town, half way from the Rhine to the Saar pits.', { hilly: true }],
  ['speyer', 'Speyer', 'Bavaria', 49.32, 8.43, [9, 9, 10, 13, 16, 18, 21, 23], 'The Emperors\' tombs, and tobacco.', { ...RIVER, farBank: 'Rhine' }],

  // Württemberg.
  ['stuttgart', 'Stuttgart', 'Württemberg', 48.78, 9.18, [42, 47, 62, 92, 117, 140, 177, 286], 'The King\'s capital, with publishers and vineyards in a bowl of hills. The estates voted for railroads last April.', { hilly: true, ships: { merchandise: 110, passengers: 330 }, draws: { coal: 3 } }],
  ['esslingen', 'Esslingen', 'Württemberg', 48.74, 9.31, [11, 13, 15, 18, 21, 22, 27, 32], 'Sparkling wine and mills on the Neckar, and room for an engine works.', { industry: 'mills', ships: { merchandise: 40 } }],
  ['ulm', 'Ulm', 'Württemberg', 48.4, 9.99, [17, 21, 23, 26, 33, 36, 43, 56], 'The minster and the new federal fortress on the Danube. The Alb stands between it and Stuttgart.', { ...RIVER, hilly: true }],
  ['heilbronn', 'Heilbronn', 'Württemberg', 49.14, 9.22, [12, 13, 15, 19, 24, 30, 38, 43], 'Paper and river trade, at the head of the Neckar barges.', { ...RIVER }],
  ['reutlingen', 'Reutlingen', 'Württemberg', 48.49, 9.21, [11, 12, 13, 14, 17, 19, 22, 29], 'Weavers and tanners under the Alb. Friedrich List was born here.', { hilly: true }],
  ['friedrichshafen', 'Friedrichshafen', 'Württemberg', 47.65, 9.48, [1, 1.5, 2, 3, 3, 3.5, 5, 7], 'Württemberg\'s harbor on Lake Constance, where the Swiss steamers call.', { port: 'lake' }],

  // Baden.
  ['mannheim', 'Mannheim', 'Baden', 49.49, 8.47, [22, 24, 27, 40, 53, 79, 141, 194], 'The highest port on the Rhine a big barge can reach, and the start of the Grand Duke\'s railroad.', { ...RIVER, ships: { merchandise: 120, passengers: 210 }, draws: { grain: 3, coal: 3 } }],
  ['heidelberg', 'Heidelberg', 'Baden', 49.41, 8.69, [14, 14, 16, 20, 25, 32, 40, 56], 'The ruin, the students and the English.', { ships: { passengers: 170 } }],
  ['karlsruhe', 'Karlsruhe', 'Baden', 49.01, 8.4, [22, 24, 30, 37, 50, 74, 97, 134], 'The Grand Duke\'s town, laid out like a fan. The liberals of the lower house voted the state line in 1838.', { ships: { passengers: 210 } }],
  ['pforzheim', 'Pforzheim', 'Baden', 48.89, 8.7, [7, 8, 14, 20, 24, 30, 43, 69], 'Watch chains and rings, at the edge of the Black Forest.', { hilly: true, ships: { merchandise: 30 } }],
  ['baden-baden', 'Baden-Baden', 'Baden', 48.76, 8.24, [6, 6, 8, 10, 12, 14, 16, 22], 'Bénazet\'s casino, where kings lose money in summer.', { hilly: true, ships: { passengers: 150 } }],
  ['offenburg', 'Offenburg', 'Baden', 48.47, 7.94, [4, 4, 5, 6, 7, 9, 14, 17], 'Where the Kinzig valley opens and the road to Strasbourg leaves the line.'],
  ['freiburg', 'Freiburg', 'Baden', 48.0, 7.85, [14, 15, 17, 25, 36, 49, 62, 83], 'A minster town under the Black Forest.', { ships: { passengers: 110 } }],
  ['konstanz', 'Constance', 'Baden', 47.66, 9.18, [6, 6, 8, 10, 13, 16, 21, 28], 'Where Hus was burned, in Baden\'s far corner on the lake.', { port: 'lake' }],

  // France across the Rhine, German after 1871.
  ['strasbourg', 'Strasbourg', 'France', 48.58, 7.75, [70, 76, 82, 86, 104, 123, 151, 179], 'A French fortress with a German name. One of the longest railroads in France runs south from it to Basel.', { ...RIVER, farBank: 'Rhine', ships: { merchandise: 110, passengers: 260 }, draws: { coal: 2 } }],
  ['mulhouse', 'Mulhouse', 'France', 47.75, 7.34, [24, 30, 46, 53, 63, 77, 89, 95], 'The calico printers, Koechlin and Dollfus, who built the Alsace railroad to sell their own engines.', { industry: 'mills', farBank: 'Rhine', ships: { merchandise: 130, passengers: 130 }, draws: { coal: 3 } }],
  ['metz', 'Metz', 'France', 49.12, 6.18, [42, 45, 57, 51, 53, 60, 58, 69], 'The great French fortress on the Moselle.', { ...RIVER, ships: { passengers: 130 } }],
];

/**
 * Towns taken off the map on 2026-12-29 and counted with a neighbor: the
 * Ruhr was too crowded to read, and these four grew into the cities beside
 * them. Their people are in the neighbor's row above. A game saved before
 * the change keeps the ones it still uses (feverCutTowns.ts).
 */
const CUT_ROWS: Row[] = [
  ['konigshutte', 'Königshütte', 'Prussia', 50.29, 18.94, [2, 4, 10, 19, 28, 36, 58, 73], 'The King\'s ironworks, and the pits beside it.', { industry: 'iron', ships: { coal: 280, merchandise: 60 } }],
  ['oberhausen', 'Oberhausen', 'Prussia', 51.47, 6.85, [0.3, 1, 3, 11, 17, 25, 42, 90], 'A manor house on an empty heath beside the Good Hope ironworks. The surveyors of the Minden road have put a station on it.', { industry: 'iron', ships: { coal: 160, merchandise: 60 } }],
  ['gelsenkirchen', 'Gelsenkirchen', 'Prussia', 51.51, 7.1, [0.8, 0.9, 2, 8, 15, 28, 37, 170], 'A village of farmers on the Emscher. The coal lies deep here, under the marl, and nobody has reached it.', COAL(60)],
  ['offenbach', 'Offenbach', 'Hesse-Darmstadt', 50.1, 8.77, [10, 11, 17, 23, 29, 35, 50, 76], 'Leather goods and carriages, next door to Frankfurt and outside its customs.', { ...RIVER, industry: 'mills' }],
];

/** The years the table counts. */
export const GERMAN_CENSUS_YEARS = [1840, 1850, 1860, 1870, 1880, 1890, 1900, 1910];

/** How much a town ships, by its size, before the scenario scales traffic: rye and beets, cattle, cloth and hardware, and its travelers. */
function shipsFor(people: number): Partial<Record<Freight, number>> {
  const five = (n: number) => 5 * Math.round(n / 5);
  return {
    grain: Math.max(10, Math.min(50, 10 + five(people / 500))),
    livestock: Math.max(5, Math.min(30, five(people / 700))),
    ...(people >= 4_000 ? { merchandise: Math.min(50, five(people / 450)) } : {}),
    passengers: Math.max(5, Math.min(100, five(people / 170))),
  };
}

const round = (n: number) => (n >= 10_000 ? Math.round(n / 1000) * 1000 : Math.max(100, Math.round(n / 100) * 100));

const toCity = ([id, name, state, lat, lon, census, note, extra]: Row): City => {
  const population = round(between(census, GERMAN_CENSUS_YEARS, 1844) * 1000);
  const { ships, ...rest } = extra ?? {};
  return { id, name, state, lat, lon, population, note, ...(population < 5_000 && !extra?.edge ? { town: true } : {}), ...rest, ships: extra?.edge ? { ...(ships ?? {}) } : { ...shipsFor(population), ...(ships ?? {}) } };
};

/** Germany's towns, as cities of the map, with their people in 1844. */
export const GERMAN_TOWNS: City[] = ROWS.map(toCity);

/** The towns cut on 2026-12-29, as they stood in 1844, for older saves. */
export const GERMAN_CUT_CITIES: City[] = CUT_ROWS.map(toCity);

/** Their people, in thousands, for each year of GERMAN_CENSUS_YEARS. */
export const GERMAN_CENSUS: Record<string, number[]> = Object.fromEntries(ROWS.map((r) => [r[0], r[5]]));
