import type { RoadHistory } from './history';

// The roads of the German states, for the Company History at the head of a
// road's log. Dates are as the standard histories give them.

export const GERMAN_HISTORIES: Record<string, RoadHistory> = {
  ludwigs: {
    founders: 'The merchants of Nuremberg and Fürth, led by Georg Zacharias Platner and Johannes Scharrer.',
    milestones: [
      [1835, 'Opens on the seventh of December between Nuremberg and Fürth, four miles, the first steam railroad in Germany. William Wilson drives the Eagle, in a top hat.'],
      [1836, 'Two barrels of beer go to Fürth by train, the first freight on a German railroad.'],
    ],
  },
  'leipzig-dresden': {
    founders: 'Gustav Harkort and the merchants of Leipzig, on the plan of Friedrich List.',
    milestones: [
      [1835, 'The shares are taken up in a day and a half.'],
      [1839, 'Opens throughout, seventy-two miles, with the first railroad tunnel on the Continent, at Oberau.'],
      [1846, 'Friedrich List, who drew the map of Germany\'s railroads and was never paid for it, shoots himself at Kufstein.'],
      [1876, 'Bought by Saxony, which will not see Prussia buy it.'],
    ],
  },
  'berlin-potsdam': {
    founders: 'Justice Counselor Robert and the Berlin banks. The King could not see the good of being in Potsdam an hour sooner.',
    milestones: [
      [1838, 'Opens from Berlin to Potsdam, the first railroad in Prussia.'],
      [1846, 'Reaches Magdeburg and becomes the Berlin, Potsdam and Magdeburg.'],
      [1880, 'Bought by the Prussian state.'],
    ],
  },
  'berlin-anhalt': {
    founders: 'Berlin merchants and the Duke of Anhalt-Köthen.',
    milestones: [
      [1841, 'Opens from Berlin to Köthen, where it meets the Magdeburg and Leipzig. August Borsig\'s first engine beats Stephenson\'s to Jüterbog by ten minutes.'],
      [1859, 'A direct line by Bitterfeld to Halle and Leipzig.'],
      [1882, 'Bought by the Prussian state.'],
    ],
  },
  'berlin-stettin': {
    founders: 'The merchants of Stettin, who wanted Berlin\'s seaport to stay in Pomerania.',
    milestones: [
      [1843, 'Opens to the Oder quays at Stettin.'],
      [1846, 'Runs on to Stargard.'],
      [1879, 'Bought by the Prussian state.'],
    ],
  },
  'berlin-hamburg': {
    founders: 'Berlin and Hamburg together, with money from both governments and Mecklenburg.',
    milestones: [
      [1846, 'Opens on the fifteenth of December, a hundred and eighty miles through five states. It goes round by Büchen because the King of Denmark will not have it in Lauenburg on any other terms.'],
      [1884, 'Bought by the Prussian state.'],
    ],
  },
  'lower-silesian': {
    founders: 'Berlin and Breslau bankers, with a guarantee of interest from the King.',
    milestones: [
      [1846, 'Opens throughout from Berlin by Frankfurt on the Oder to Breslau.'],
      [1850, 'Cannot earn its interest, and the state takes over its running.'],
      [1852, 'The first private railroad the Prussian state buys outright.'],
    ],
  },
  'upper-silesian': {
    founders: 'The mine-owning magnates of Upper Silesia and the merchants of Breslau.',
    milestones: [
      [1842, 'Opens from Breslau toward Oppeln.'],
      [1846, 'Reaches Myslowitz and the coal, on the border of Russian Poland and Cracow.'],
      [1857, 'Run by the state for its shareholders\' account.'],
      [1883, 'Bought by the Prussian state.'],
    ],
  },
  wilhelmsbahn: {
    founders: 'Prince Lichnowsky, to join Prussia\'s railroads to Austria\'s.',
    milestones: [
      [1848, 'Meets the Emperor Ferdinand\'s Northern Railway at Oderberg, and a passenger can ride from Berlin to Vienna.'],
      [1848, 'Prince Lichnowsky, a deputy at Frankfurt, is killed by a crowd in September.'],
    ],
  },
  'breslau-freiburg': {
    founders: 'Count Burghauss and the Breslau bankers, for the Waldenburg coal.',
    milestones: [
      [1843, 'Opens from Breslau to Freiburg at the foot of the hills.'],
      [1853, 'Reaches the pits at Waldenburg.'],
    ],
  },
  'stargard-posen': {
    founders: 'Stettin merchants, with a guarantee from the King.',
    milestones: [
      [1848, 'Opens to Posen, the first railroad in the province.'],
      [1851, 'The state takes over its running, as part of the way to the East.'],
    ],
  },
  'cologne-minden': {
    founders: 'David Hansemann and the bankers of Cologne, with a seventh of the shares taken by the King of Prussia.',
    milestones: [
      [1843, 'Granted its concession in December, and oversubscribed in a morning.'],
      [1847, 'Opens throughout on the fifteenth of October, from Deutz by Duisburg, Dortmund and Hamm to Minden. With the Hanoverian line it joins the Rhine to Berlin.'],
      [1859, 'The great lattice bridge at Cologne is finished, and trains cross the Rhine.'],
      [1860, 'Carries Ruhr coal to Berlin at one pfennig the hundredweight and mile.'],
      [1865, 'Buys back the state\'s rights in it, and gives Bismarck the money for a war.'],
      [1879, 'Bought by the Prussian state, the first of the great ones to go.'],
    ],
  },
  rhenish: {
    founders: 'Ludolf Camphausen and the bankers of Cologne, joined by David Hansemann of Aachen.',
    milestones: [
      [1837, 'Granted its concession, after a quarrel over whether it should pass through Aachen or round it.'],
      [1841, 'Opens to Aachen, through the tunnel at Königsdorf, the longest in Germany.'],
      [1843, 'Joined to the Belgian railroads at Herbesthal in October, the first line across a German border. It is called the Iron Rhine.'],
      [1844, 'Gustav Mevissen becomes its president, at twenty-nine.'],
      [1858, 'Reaches up the Rhine toward Koblenz and Bingen.'],
      [1880, 'Bought by the Prussian state. Mevissen fought it, and signed.'],
    ],
  },
  'bonn-cologne': {
    founders: 'Bonn citizens and the Cologne bankers.',
    milestones: [
      [1844, 'Opens in February, up the left bank of the Rhine.'],
      [1857, 'Bought by the Rhenish.'],
    ],
  },
  'dusseldorf-elberfeld': {
    founders: 'The manufacturers of the Wuppertal, on the urging of Friedrich Harkort.',
    milestones: [
      [1838, 'Opens from Düsseldorf to Erkrath, the first steam railroad in the western provinces.'],
      [1841, 'Climbs to Elberfeld with a rope and pulleys on the Hochdahl incline.'],
      [1857, 'Taken into the Bergisch-Märkisch.'],
    ],
  },
  'bergisch-markisch': {
    founders: 'The manufacturers of Elberfeld and Barmen, with a quarter of the stock taken by the King.',
    milestones: [
      [1844, 'Granted its concession in July.'],
      [1848, 'Opens from Elberfeld to Dortmund, through the hills the Cologne and Minden had avoided.'],
      [1850, 'Short of money, it hands its running to the state.'],
      [1861, 'Reaches Siegen and the ore by the Ruhr and Sieg line.'],
      [1882, 'Bought by the Prussian state.'],
    ],
  },
  'aachen-dusseldorf': {
    founders: 'The cloth towns of Aachen and Gladbach.',
    milestones: [
      [1849, 'The first section opens through Viersen to Homberg on the Rhine.'],
      [1852, 'A steam ferry carries whole trains across the Rhine at Ruhrort.'],
      [1866, 'Taken into the Bergisch-Märkisch.'],
    ],
  },
  taunus: {
    founders: 'The Rothschild and Bethmann houses of Frankfurt, under charters from three governments.',
    milestones: [
      [1840, 'Opens from Frankfurt to Wiesbaden and the bridge head at Mainz. English visitors to the spas fill the first class.'],
      [1872, 'Bought by the Hessian Ludwig, and then by Prussia.'],
    ],
  },
  'palatine-ludwigs': {
    founders: 'The merchants of Speyer and Ludwigshafen, with a guarantee from the King of Bavaria.',
    milestones: [
      [1849, 'Opens from the Rhine to the Saar pits at Bexbach, and Saar coal reaches the river.'],
      [1909, 'Taken over by Bavaria, among the last of the great private roads.'],
    ],
  },
  'hessian-ludwig': {
    founders: 'The merchants of Mainz.',
    milestones: [
      [1845, 'Licensed by the Grand Duke.'],
      [1853, 'Opens to Worms and the Palatine border.'],
      [1862, 'Crosses the Rhine at Mainz on its own bridge.'],
      [1897, 'Bought by Prussia and Hesse together.'],
    ],
  },
  'frankfurt-hanau': {
    founders: 'The goldsmiths of Hanau.',
    milestones: [
      [1848, 'Opens in September, a week before the barricades go up in Frankfurt.'],
      [1854, 'Joined to the Bavarian line at Aschaffenburg.'],
    ],
  },
  'hesse-northern': {
    founders: 'A Berlin and Kassel company with the Elector\'s name on it.',
    milestones: [
      [1848, 'Opens the first of its line south of Kassel.'],
      [1849, 'Joined to the Thuringian at Gerstungen.'],
      [1868, 'Bought by the Bergisch-Märkisch after Prussia took Hesse.'],
    ],
  },
  'magdeburg-leipzig': {
    founders: 'Mayor August Wilhelm Francke and the merchants of Magdeburg.',
    milestones: [
      [1840, 'Opens throughout to Leipzig, across the borders of Prussia, Anhalt and Saxony. It pays ten percent and more for years on end.'],
      [1876, 'Bought by the Magdeburg and Halberstadt.'],
    ],
  },
  'magdeburg-halberstadt': {
    founders: 'Magdeburg merchants, for the sugar country under the Harz.',
    milestones: [
      [1843, 'Opens to Halberstadt, and meets the Brunswick state line at Oschersleben.'],
      [1879, 'Bought by the Prussian state.'],
    ],
  },
  'magdeburg-wittenberge': {
    founders: 'Magdeburg merchants, who wanted the way to Hamburg.',
    milestones: [
      [1849, 'Opens down the Elbe to meet the Hamburg line.'],
      [1851, 'Bridges the Elbe at Wittenberge.'],
      [1863, 'Bought by the Magdeburg and Halberstadt.'],
    ],
  },
  thuringian: {
    founders: 'The King of Prussia and the Dukes of Saxe-Weimar and Saxe-Coburg-Gotha, who took a quarter of the shares.',
    milestones: [
      [1847, 'Opens from Halle by Weimar, Erfurt and Gotha to Eisenach.'],
      [1849, 'Reaches Gerstungen and joins Berlin to Frankfurt by way of Kassel.'],
      [1882, 'Bought by the Prussian state.'],
    ],
  },
  'saxon-bavarian': {
    founders: 'Leipzig men, under a treaty between Saxony and Bavaria.',
    milestones: [
      [1842, 'Opens from Leipzig to Altenburg.'],
      [1847, 'Runs out of money at the valleys of the Göltzsch and the Elster, and is bought by the Saxon state.'],
      [1851, 'The two viaducts are finished, twenty-six million bricks in the one and twelve in the other, and trains run from Leipzig to Nuremberg.'],
    ],
  },
  'saxon-silesian': {
    founders: 'Dresden bankers, with a third of the money from the Saxon state.',
    milestones: [
      [1847, 'Opens to Görlitz and the Prussian line for Breslau.'],
      [1851, 'Bought by the Saxon state.'],
    ],
  },
  'chemnitz-riesa': {
    founders: 'The spinners and machine makers of Chemnitz.',
    milestones: [
      [1847, 'Opens to Döbeln and stops for want of money.'],
      [1850, 'Bought by the Saxon state.'],
      [1852, 'Reaches Chemnitz.'],
    ],
  },
  'altona-kiel': {
    founders: 'The merchants of Altona and Kiel, under the King of Denmark.',
    milestones: [
      [1844, 'Opens in September and joins the North Sea to the Baltic.'],
      [1864, 'Carries the Prussian and Austrian armies to the war with its old master.'],
      [1884, 'Bought by the Prussian state.'],
    ],
  },
  mecklenburg: {
    founders: 'The towns of Schwerin, Wismar and Rostock, with a subscription from the Grand Duke.',
    milestones: [
      [1847, 'Opens from Hagenow to Schwerin.'],
      [1850, 'Reaches Rostock.'],
      [1873, 'Bought by the state, sold again, and bought again.'],
    ],
  },
  'lubeck-buchen': {
    founders: 'The Senate and merchants of Lübeck, after ten years of Danish refusals.',
    milestones: [
      [1851, 'Opens to Büchen on the Berlin and Hamburg.'],
      [1865, 'Opens its own line to Hamburg.'],
      [1938, 'Bought by the Reich, one of the last.'],
    ],
  },
  'bavarian-eastern': {
    founders: 'Prince Thurn und Taxis and the bankers of Nuremberg and Regensburg.',
    milestones: [
      [1856, 'Granted a privilege by the King, who is tired of paying for railroads himself.'],
      [1859, 'Opens from Nuremberg to Regensburg, Landshut and Munich.'],
      [1876, 'Bought back by Bavaria, before Prussia or the Reich can think of it.'],
    ],
  },
  'prussian-eastern': {
    founders: 'King Frederick William IV, over the head of a Diet that would not lend him the money.',
    milestones: [
      [1847, 'The United Diet refuses the loan, and the works stop.'],
      [1851, 'Opens from Kreuz to Bromberg.'],
      [1853, 'Reaches Königsberg, but for two bridges.'],
      [1857, 'The bridges over the Vistula at Dirschau and the Nogat at Marienburg are opened, the longest spans in Europe.'],
      [1860, 'Joined to the Russian railroad at Eydtkuhnen.'],
    ],
  },
  'prussian-western': {
    founders: 'August von der Heydt, minister of trade.',
    milestones: [
      [1850, 'Opens the first of the Westphalian line, bought half-built from a company that had failed.'],
      [1852, 'The Saarbrücken line carries the state\'s own coal from the state\'s own pits.'],
    ],
  },
  'brunswick-state': {
    founders: 'Philipp August von Amsberg, privy counselor to the Duke of Brunswick.',
    milestones: [
      [1838, 'Opens from Brunswick to Wolfenbüttel, the first state railroad in Germany.'],
      [1843, 'Joined to Magdeburg at Oschersleben, and to Hanover the year after.'],
      [1870, 'Sold to a company, which sells it to Prussia in 1884.'],
    ],
  },
  'baden-state': {
    founders: 'The Baden Diet, which voted a state railroad in 1838.',
    milestones: [
      [1840, 'Opens from Mannheim to Heidelberg, on a gauge of five feet three.'],
      [1845, 'Reaches Freiburg.'],
      [1855, 'The last of the broad gauge is taken up. Every engine and wagon has been rebuilt.'],
    ],
  },
  'bavaria-state': {
    founders: 'King Ludwig I, who preferred a canal and changed his mind.',
    milestones: [
      [1844, 'Opens from Nuremberg to Bamberg, the first part of the Ludwig South-North line, and takes over the Munich and Augsburg company.'],
      [1853, 'Reaches Lindau on Lake Constance.'],
      [1854, 'Runs by Würzburg to Aschaffenburg.'],
    ],
  },
  'wurttemberg-state': {
    founders: 'King Wilhelm I and his engineer Karl Etzel.',
    milestones: [
      [1845, 'Opens from Cannstatt to Untertürkheim.'],
      [1850, 'Climbs the Geislingen incline and joins Heilbronn to Lake Constance.'],
    ],
  },
  'hanover-state': {
    founders: 'King Ernest Augustus, who said he did not want every shoemaker and tailor traveling as fast as he did.',
    milestones: [
      [1843, 'Opens from Hanover to Lehrte.'],
      [1847, 'Reaches Minden, Bremen and Harburg.'],
      [1866, 'Becomes Prussian with the kingdom.'],
    ],
  },
  'saxony-state': {
    founders: 'The Kingdom of Saxony, which buys what its companies cannot finish.',
    milestones: [
      [1847, 'Buys the Saxon-Bavarian.'],
      [1851, 'Opens through the Elbe gorge to Bodenbach and Prague.'],
    ],
  },
  'main-neckar': {
    founders: 'Frankfurt, Hesse-Darmstadt and Baden, each owning a share.',
    milestones: [[1846, 'Opens from Frankfurt by Darmstadt to Heidelberg.'], [1902, 'Comes under Prussia, Hesse and Baden together.']],
  },
  'main-weser': {
    founders: 'Electoral Hesse, Hesse-Darmstadt and Frankfurt.',
    milestones: [[1852, 'Opens throughout from Kassel to Frankfurt.'], [1868, 'Prussian, with Electoral Hesse and Frankfurt.']],
  },
  'nassau-state': {
    founders: 'The Duke of Nassau, after two companies had failed him.',
    milestones: [[1861, 'The Duke takes over the unfinished lines on the Rhine and the Lahn.'], [1866, 'Becomes Prussian with the duchy.']],
  },
  'berlin-gorlitz': {
    founders: 'Bethel Henry Strousberg, who built it for shares in place of money.',
    milestones: [
      [1866, 'Opens from Berlin to Cottbus.'],
      [1867, 'Reaches Görlitz on the last day of the year.'],
      [1882, 'Bought by the Prussian state.'],
    ],
  },
  'right-oder': {
    founders: 'The coal and iron lords of Upper Silesia, against the rates of the Upper Silesian.',
    milestones: [
      [1868, 'Opens from Breslau to Beuthen, on the right bank of the river.'],
      [1883, 'Bought by the Prussian state.'],
    ],
  },
  'oldenburg-state': {
    founders: 'Grand Duke Peter of Oldenburg.',
    milestones: [
      [1864, 'Prussia promises the lines in return for a road across the duchy to its harbor on the Jade.'],
      [1867, 'Opens from Bremen by Oldenburg to Heppens, soon renamed Wilhelmshaven.'],
      [1920, 'Joins the Reich\'s railroads.'],
    ],
  },
  'nordhausen-erfurt': {
    founders: 'The distillers and millers of Nordhausen.',
    milestones: [
      [1869, 'Opens from Nordhausen by Sondershausen to Erfurt.'],
      [1887, 'Bought by the Prussian state.'],
    ],
  },
  'markisch-posen': {
    founders: 'Berlin contractors and landowners of the province of Posen.',
    milestones: [
      [1870, 'Opens from Frankfurt on the Oder to Posen, and from Guben to join it, three weeks before the war.'],
      [1882, 'Bought by the Prussian state.'],
    ],
  },
  'halle-sorau': {
    founders: 'Strousberg again, with the towns along the line.',
    milestones: [
      [1871, 'Opens its first piece, from Guben to Cottbus.'],
      [1872, 'Opens to Halle, while its builder is running out of money.'],
      [1875, 'Strousberg is bankrupt, and the state soon has to run the road for him.'],
    ],
  },
  'hanover-altenbeken': {
    founders: 'Strousberg, under a concession of November 1868.',
    milestones: [
      [1872, 'Opens from Hanover by Hameln to Altenbeken.'],
      [1875, 'Opens a line across it from Löhne to Hildesheim and the Harz. Its builder is bankrupt the same autumn, and the Magdeburg and Halberstadt runs it.'],
      [1880, 'Bought by the Prussian state.'],
    ],
  },
  'berlin-northern': {
    founders: 'Prince Putbus of Rügen, who lent his name, and the contractors who asked for it.',
    milestones: [
      [1873, 'Lasker names the prince in the Prussian chamber.'],
      [1875, 'Winds itself up with the line half built. Prussia buys what there is.'],
      [1878, 'The state opens the line to Stralsund.'],
    ],
  },
  'berlin-dresden': {
    founders: 'Berlin bankers, in the summer of 1872.',
    milestones: [
      [1875, 'Opens from Berlin by Elsterwerda to Dresden, the third way between the two cities.'],
      [1877, 'Prussia takes over the running of it. Saxony objects.'],
      [1887, 'Bought by Prussia, which sells Saxony the end of it.'],
    ],
  },
};
