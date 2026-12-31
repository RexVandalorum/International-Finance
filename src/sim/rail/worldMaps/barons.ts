import type { Objective } from '../objectivesBook';
import type { Baron } from '../types';
import { CHINA, EUROPE, INDIA, RUSSIA, SOUTH_AMERICA } from './exchanges';

// The men of history on the maps of the wider world: who held which of the
// map's railroads when it opens, who came later, what they were after, and
// how they left. Their years and their roads are the record. Their money,
// their tempers and the words the papers give them are judgment. In a
// sandbox they are the rivals first, before any newcomer is made up.

/** A road a man of history holds when the map opens: who, under what name, and how much of the stock. */
export interface Held {
  baron: string;
  control: string;
  insiders: number;
}

interface Cast {
  barons: Baron[];
  /** By the road's own id on its map, without the map's prefix. */
  held: Record<string, Held>;
  aims: Record<string, Objective[]>;
}

const SA: Cast = {
  barons: [
    {
      id: 'grace', name: 'Michael P. Grace', born: 1842, color: '#1747a6', cash: 900_000, leaves: 1920, leavesMonth: 9,
      leavesText: 'Michael Grace is dead in London at seventy-eight. He paid Peru\'s debts with Peru\'s railroads, and the Peruvians have not decided whether to thank him.',
      blurb: 'An Irishman of the house of W. R. Grace, who sold guano and nitrate in Lima and has just taken Peru\'s whole foreign debt off its hands in exchange for its railroads for sixty-six years, the guano, a steamer on Lake Titicaca and three million acres.',
      aims: { aggression: 0.4, raiding: 0.5, building: 0.7, pooling: 0.6, targets: ['sa-peru-central', 'sa-peru-southern'], plans: [['sa-peru-central', 'la-oroya', 'huancayo'], ['sa-peru-central', 'la-oroya', 'cerro-de-pasco']], summary: 'Wants the railroads of Peru finished, and paid for by the bondholders in London.' },
    },
    {
      id: 'arce', name: 'Aniceto Arce', born: 1824, color: '#8c1d2a', cash: 700_000, leaves: 1906, leavesMonth: 8,
      leavesText: 'Aniceto Arce, the silver king of Huanchaca, is dead at eighty-two. He was President of Bolivia and built its first railroad, and got the country out of the war with Chile with the railroad running into Chile.',
      blurb: 'The owner of the Huanchaca silver mines and President of Bolivia, who means his silver to go down to the sea at Antofagasta by rail. He is called a traitor for making peace with Chile, and the railroad is the reason.',
      aims: { aggression: 0.5, raiding: 0.3, building: 0.85, pooling: 0.4, targets: ['sa-antofagasta-bolivia'], plans: [['sa-antofagasta-bolivia', 'oruro', 'la-paz'], ['sa-antofagasta-bolivia', 'uyuni', 'potosi']], summary: 'Wants a railroad from the silver mines of Bolivia to the sea, and from the sea to La Paz.' },
    },
    {
      id: 'clark', name: 'Juan Clark', born: 1840, color: '#d08a00', cash: 500_000, leaves: 1907, leavesMonth: 3,
      leavesText: 'Juan Clark is dead. He and his brother Mateo have spent thirty years trying to take a railroad over the Andes. They have got as far as the mountains.',
      blurb: 'A Chilean of English family, who laid the telegraph over the Andes with his brother and has a concession to take a railroad from Buenos Aires to Valparaíso the same way. The Buenos Aires and Pacific is his first half of it.',
      aims: { aggression: 0.45, raiding: 0.4, building: 0.95, pooling: 0.5, targets: ['sa-pacific-argentine', 'sa-western-argentine', 'sa-chilean-state'], plans: [['sa-pacific-argentine', 'mendoza', 'santiago'], ['sa-pacific-argentine', 'mercedes', 'buenos-aires']], summary: 'Wants a railroad over the Andes from the Atlantic to the Pacific, under his name.' },
    },
    {
      id: 'tornquist', name: 'Ernesto Tornquist', born: 1842, color: '#21862f', cash: 800_000, leaves: 1908, leavesMonth: 9,
      leavesText: 'Ernesto Tornquist is dead at sixty-six. He found the money for the Conversion Office, a sugar mill, a meat works, a bank and half the presidents of the Republic.',
      blurb: 'A merchant of Buenos Aires with a German father, a Swedish wife and a bank of his own. He keeps out of the cédulas and lends to those who did not.',
      aims: { aggression: 0.35, raiding: 0.75, building: 0.4, pooling: 0.7, targets: ['sa-santa-fe-colonies', 'sa-central-norte', 'sa-western-argentine'], summary: 'Wants whatever the boom leaves behind, at the price the bust puts on it.' },
    },
    {
      id: 'casey', name: 'Eduardo Casey', born: 1847, color: '#7a3fa0', cash: 600_000, leaves: 1890, leavesMonth: 12,
      leavesText: 'Eduardo Casey is ruined. The Provincial Bank lent him everything, and the land it was lent on will not fetch the interest.',
      broke: { house: 'sa-provincia', spared: 'Eduardo Casey has come through the panic with his land and most of his debts. He is the only man in Buenos Aires who is sorry not to be ruined, as it would have been simpler.', dies: 1906, month: 7, text: 'Eduardo Casey is dead in Buenos Aires, at fifty-nine.' },
      blurb: 'The greatest land speculator of the province, who owns a town named after a one-eyed deer and has bought the dock company of Montevideo with money borrowed from the Provincial Bank.',
      aims: { aggression: 0.75, raiding: 0.9, building: 0.6, pooling: 0.2, targets: ['sa-western-argentine', 'sa-great-southern', 'sa-central-uruguay'], summary: 'Wants land on every line that is built, and every line built where he has land.' },
    },
    {
      id: 'mayrink', name: 'Francisco de Paula Mayrink', born: 1839, color: '#0e7c86', cash: 700_000, leaves: 1906, leavesMonth: 4,
      leavesText: 'Francisco de Paula Mayrink is dead in Rio. He was the richest man of the Encilhamento, and the Sorocabana he made of two railroads is the state of São Paulo\'s now.',
      blurb: 'A banker of the Encilhamento, the paper boom of the Republic, who joined the Sorocabana and the Ituana and floated the pair at a price their earnings have not yet heard of.',
      aims: { aggression: 0.6, raiding: 0.7, building: 0.7, pooling: 0.3, targets: ['sa-sorocabana', 'sa-mogiana', 'sa-leopoldina'], plans: [['sa-sorocabana', 'sorocaba', 'bauru']], summary: 'Wants the railroads of São Paulo in one company, and its shares in everyone\'s hands but his.' },
    },
    {
      id: 'farquhar', name: 'Percival Farquhar', born: 1864, color: '#b0413e', cash: 1_200_000, arrives: 1905, arrivesMonth: 6,
      arrivesText: 'Percival Farquhar of York, Pennsylvania, has the trams and lights of Rio and wants the railroads. He has French money, a company in Maine and a map of Brazil with most of it marked.',
      takesOver: [
        { railroad: 'sa-sorocabana', from: 'board', year: 1907, month: 7, text: 'Percival Farquhar\'s Brazil Railway Company has leased the Sorocabana from the state of São Paulo for sixty years.' },
        { railroad: 'sa-parana-railway', from: 'board', year: 1908, month: 3, text: 'The Brazil Railway Company has bought the Paraná railroad, and means to go on through the forest to Rio Grande.' },
        { railroad: 'sa-rio-grande-railway', from: 'board', year: 1910, month: 5, text: 'The Brazil Railway Company has the railroads of Rio Grande do Sul. Mr. Farquhar now runs more track than anyone south of the equator.' },
      ],
      leaves: 1914, leavesMonth: 10,
      leavesText: 'The Brazil Railway Company is in receivership, with Mr. Farquhar\'s railroads, ports, cattle and timber inside it. The French bondholders have formed a committee.',
      broke: { spared: 'The Brazil Railway Company has met its coupons, by the skin of its teeth. Mr. Farquhar is said to be in Paris looking for more.', dies: 1953, month: 8, text: 'Percival Farquhar is dead in New York at eighty-nine, still planning railroads in Brazil.' },
      blurb: 'A Quaker\'s son from Pennsylvania, who made money in the trams of Havana and wants to own everything in Brazil that moves.',
      aims: { aggression: 0.85, raiding: 0.95, building: 0.8, pooling: 0.2, targets: ['sa-sorocabana', 'sa-parana-railway', 'sa-rio-grande-railway', 'sa-mogiana', 'sa-leopoldina'], summary: 'Wants every railroad in Brazil in one company, and the money from Paris to pay for it.' },
    },
  ],
  held: {
    'peru-central': { baron: 'grace', control: 'Michael P. Grace, for the Peruvian Corporation', insiders: 0.45 },
    'peru-southern': { baron: 'grace', control: 'Michael P. Grace, for the Peruvian Corporation', insiders: 0.45 },
    'antofagasta-bolivia': { baron: 'arce', control: 'Aniceto Arce, for the Huanchaca Company', insiders: 0.4 },
    'pacific-argentine': { baron: 'clark', control: 'Juan Clark and Company', insiders: 0.3 },
    sorocabana: { baron: 'mayrink', control: 'Francisco de Paula Mayrink', insiders: 0.3 },
  },
  aims: {
    grace: [
      { kind: 'keep', label: 'The Peruvian Corporation\'s railroads', roads: ['sa-peru-central'], why: 'He took it in payment of Peru\'s debts.' },
      { kind: 'build', label: 'The Central over the Andes to Huancayo' },
    ],
    arce: [
      { kind: 'keep', label: 'Silver down to the sea at Antofagasta', roads: ['sa-antofagasta-bolivia'], why: 'It carries his silver.' },
      { kind: 'build', label: 'A railroad to La Paz' },
    ],
    clark: [
      { kind: 'through', label: 'From the Atlantic to the Pacific over the Andes', from: 'buenos-aires', to: 'santiago' },
      { kind: 'build', label: 'The Pacific line on to Mendoza and the pass' },
    ],
    tornquist: [
      { kind: 'fortune', label: 'The house that is left when the others are gone', target: 3_000_000 },
      { kind: 'roads', label: 'The railroads that the boom could not pay for', roads: ['sa-santa-fe-colonies', 'sa-central-norte'], why: 'It was built in the boom and can be bought in the bust.' },
    ],
    casey: [
      { kind: 'fortune', label: 'Land in every part of the province', target: 2_500_000 },
      { kind: 'roads', label: 'The Western, which the province is selling', roads: ['sa-western-argentine'], why: 'It runs through his land.' },
    ],
    mayrink: [
      { kind: 'keep', label: 'The Sorocabana and the Ituana in one company', roads: ['sa-sorocabana'], why: 'He made it out of two.' },
      { kind: 'build', label: 'The Sorocabana into the coffee country' },
    ],
    farquhar: [
      { kind: 'roads', label: 'Every railroad in southern Brazil', roads: ['sa-sorocabana', 'sa-parana-railway', 'sa-rio-grande-railway'], why: 'It is in Brazil.' },
      { kind: 'fortune', label: 'An empire in the jungle', target: 6_000_000 },
    ],
  },
};

const EU: Cast = {
  barons: [
    {
      id: 'rothschild', name: 'Alphonse de Rothschild', born: 1827, color: '#1747a6', cash: 4_000_000, leaves: 1905, leavesMonth: 5,
      leavesText: 'Baron Alphonse de Rothschild is dead in Paris at seventy-seven. He raised the five milliards to pay the Germans, and the Nord ran on time for forty years.',
      blurb: 'The head of the Paris house since his father died two years ago. He has the Nord, the Austrian Southern and the Madrid and Zaragoza, and he does not need any of them.',
      aims: { aggression: 0.3, raiding: 0.4, building: 0.5, pooling: 0.95, targets: ['eu-nord', 'eu-sudbahn', 'eu-mza', 'eu-upper-italian'], summary: 'Wants the Nord to pay, the others to pay, and nothing done in a hurry.' },
    },
    {
      id: 'pereire', name: 'Isaac Péreire', born: 1806, color: '#8c1d2a', cash: 1_500_000, leaves: 1880, leavesMonth: 7, heir: 'eugene-pereire',
      leavesText: 'Isaac Péreire is dead at Armainvilliers. He and his brother laid the first railroad in France, to Saint-Germain, and their own the last of them, to Arcachon.',
      blurb: 'A Portuguese Jew of Bordeaux and a disciple of Saint-Simon, who built railroads and banks across Europe with his brother Émile. The Rothschilds took the Crédit Mobilier from them in 1867. They still have the Midi, and the Spanish Northern.',
      aims: { aggression: 0.7, raiding: 0.6, building: 0.95, pooling: 0.4, targets: ['eu-midi', 'eu-norte', 'eu-paris-orleans', 'eu-portuguese'], plans: [['eu-norte', 'valladolid', 'oviedo'], ['eu-midi', 'toulouse', 'bayonne']], summary: 'Wants railroads built for the good of mankind, by the Péreires, against the Rothschilds.' },
    },
    {
      id: 'eugene-pereire', name: 'Eugène Péreire', born: 1831, color: '#8c1d2a', cash: 900_000, heirOf: 'pereire', arrives: 1880, arrivesMonth: 7, leaves: 1908, leavesMonth: 10,
      blurb: 'Isaac\'s son, an engineer of the École Centrale. He has the Midi and the Transatlantique, and less of his father\'s fire.',
      aims: { aggression: 0.4, raiding: 0.4, building: 0.7, pooling: 0.6, targets: ['eu-midi', 'eu-norte'], summary: 'Wants the family\'s roads kept, and better run than they were.' },
    },
    {
      id: 'talabot', name: 'Paulin Talabot', born: 1799, color: '#d08a00', cash: 1_000_000, leaves: 1882, leavesMonth: 6,
      leavesText: 'Paulin Talabot has given up the PLM at eighty-three, nearly blind. He built it from the coal pits of the Gard, and wanted Suez before de Lesseps did.',
      blurb: 'An engineer of the Polytechnique who built the line from the Gard coal to the Rhône, then the line from Paris to Marseilles, then the Société Générale to pay for them. The Paris, Lyons and Mediterranean is the greatest railroad in France and it is his.',
      aims: { aggression: 0.5, raiding: 0.45, building: 0.8, pooling: 0.7, targets: ['eu-plm', 'eu-swiss-central', 'eu-upper-italian'], plans: [['eu-plm', 'grenoble', 'turin'], ['eu-plm', 'nice', 'genoa']], summary: 'Wants the PLM to reach the Alps, Italy and the sea at every point.' },
    },
    {
      id: 'hirsch', name: 'Maurice de Hirsch', born: 1831, color: '#21862f', cash: 2_000_000, leaves: 1896, leavesMonth: 4,
      leavesText: 'Baron Hirsch is dead in Hungary at sixty-four. He gave most of what the Oriental Railway earned him to Jewish farmers in the Argentine and Canada.',
      blurb: 'A Bavarian banker\'s son who married a Bischoffsheim. He has the Sultan\'s concession for a railroad from Constantinople to Vienna, is paid by the kilometer, and has noticed that the kilometers are longer where the line winds.',
      aims: { aggression: 0.7, raiding: 0.6, building: 0.9, pooling: 0.5, targets: ['eu-oriental', 'eu-theiss', 'eu-staatsbahn'], plans: [['eu-oriental', 'philippopolis', 'sofia'], ['eu-oriental', 'uskub', 'nish']], summary: 'Wants the Oriental Railway joined to Vienna, and paid for by the kilometer.' },
    },
    {
      id: 'bastogi', name: 'Pietro Bastogi', born: 1808, color: '#0e7c86', cash: 700_000, leaves: 1899, leavesMonth: 2,
      leavesText: 'Count Pietro Bastogi is dead in Florence. He was the kingdom\'s first finance minister and its Southern Railway\'s founder, and a parliamentary inquiry could never decide which he had been for first.',
      blurb: 'A Florentine banker and Mazzinian who became Italy\'s first finance minister and then the founder of the Southern Railway, which the government paid him to build. The inquiry into the contract has made his name.',
      aims: { aggression: 0.4, raiding: 0.5, building: 0.75, pooling: 0.6, targets: ['eu-southern-italian', 'eu-roman', 'eu-upper-italian'], plans: [['eu-southern-italian', 'naples', 'reggio']], summary: 'Wants the railroads of the new Italy in Italian hands, which is to say in his.' },
    },
    {
      id: 'moon', name: 'Richard Moon', born: 1814, color: '#7a3fa0', cash: 600_000, leaves: 1891, leavesMonth: 2,
      leavesText: 'Sir Richard Moon has given up the chair of the London and North Western after thirty years. He never took a holiday and never forgave a director for taking one.',
      blurb: 'The chairman of the London and North Western, the largest joint stock company in the world. A Liverpool merchant who goes over the line on foot and likes his engines small and his dividends large.',
      aims: { aggression: 0.6, raiding: 0.4, building: 0.4, pooling: 0.85, targets: ['eu-north-western', 'eu-great-northern'], summary: 'Wants the North Western to pay seven percent, and other companies to keep off it.' },
    },
    {
      id: 'bleichroder', name: 'Gerson Bleichröder', born: 1822, color: '#4a6b2a', cash: 2_500_000, leaves: 1893, leavesMonth: 2,
      leavesText: 'Gerson von Bleichröder is dead in Berlin, almost blind. He found the money for three wars and Prince Bismarck\'s estates, and never sat at a court dinner without being reminded where he came from.',
      blurb: 'Bismarck\'s banker in Berlin, the first Jew in Prussia to be ennobled without being baptized. He bought the Rumanian railroads back from Strousberg\'s creditors and looks after the Chancellor\'s money and some of his policy.',
      aims: { aggression: 0.35, raiding: 0.7, building: 0.4, pooling: 0.8, targets: ['eu-cologne-minden', 'eu-berlin-hamburg', 'eu-upper-silesian', 'eu-prussian-eastern'], summary: 'Wants the Prussian roads bought by the state, at a price he has arranged.' },
    },
    {
      id: 'bontoux', name: 'Paul Eugène Bontoux', born: 1820, color: '#b0413e', cash: 900_000, arrives: 1878, arrivesMonth: 6, leaves: 1882, leavesMonth: 1,
      leavesText: 'Paul Bontoux is arrested in his house. The Union Générale has failed, and he says it is the work of the Jews and the Protestants.',
      arrivesText: 'Paul Bontoux, who ran the Austrian Southern for the Rothschilds and fell out with them, has taken over the Union Générale. He means it to be the bank of Catholic France and of the Balkan railroads, and the Rothschilds\' ruin.',
      broke: { house: 'eu-union-generale', spared: 'The Union Générale has come through January. Paul Bontoux says that he was never worried, and the Catholic families of Lyons say a mass.', dies: 1904, month: 6, text: 'Paul Bontoux is dead, back from his exile in Spain. He was sentenced for the Union Générale and wrote a book to say it was other people\'s doing.' },
      blurb: 'An engineer from the Hautes-Alpes who built the Austrian Southern and was dismissed by the Rothschilds. He says the Jewish and Protestant banks are the enemy of France.',
      aims: { aggression: 0.95, raiding: 0.9, building: 0.7, pooling: 0.1, targets: ['eu-sudbahn', 'eu-oriental', 'eu-staatsbahn', 'eu-galician'], summary: 'Wants the Rothschilds out of every railroad in Austria and the Balkans, and the Pope\'s money in.' },
    },
  ],
  held: {
    nord: { baron: 'rothschild', control: 'The Rothschilds', insiders: 0.3 },
    mza: { baron: 'rothschild', control: 'The Rothschilds', insiders: 0.25 },
    sudbahn: { baron: 'rothschild', control: 'The Rothschilds, from Vienna', insiders: 0.25 },
    midi: { baron: 'pereire', control: 'The Péreire brothers', insiders: 0.3 },
    norte: { baron: 'pereire', control: 'The Péreires, for the Crédit Mobilier Espagnol', insiders: 0.25 },
    plm: { baron: 'talabot', control: 'Paulin Talabot', insiders: 0.2 },
    oriental: { baron: 'hirsch', control: 'Baron Hirsch', insiders: 0.5 },
    'southern-italian': { baron: 'bastogi', control: 'Count Bastogi', insiders: 0.3 },
    'north-western': { baron: 'moon', control: 'Richard Moon, chairman', insiders: 0.15 },
  },
  aims: {
    rothschild: [
      { kind: 'keep', label: 'The Nord', roads: ['eu-nord'], why: 'It was his father\'s.' },
      { kind: 'dividends', label: 'A safe dividend on every Rothschild road', target: 0.06 },
    ],
    pereire: [
      { kind: 'build', label: 'The Spanish Northern to the coal of Asturias' },
      { kind: 'roads', label: 'Railroads the Rothschilds want', roads: ['eu-paris-orleans', 'eu-portuguese'], why: 'The Rothschilds want it.' },
    ],
    'eugene-pereire': [
      { kind: 'keep', label: 'The Midi', roads: ['eu-midi'], why: 'His father and uncle built it.' },
      { kind: 'dividends', label: 'A dividend the family can live on', target: 0.06 },
    ],
    talabot: [
      { kind: 'through', label: 'From Paris to Italy over the Alps', from: 'paris', to: 'turin' },
      { kind: 'build', label: 'The PLM to Italy' },
    ],
    hirsch: [
      { kind: 'through', label: 'Constantinople to Vienna by rail', from: 'constantinople', to: 'vienna' },
      { kind: 'build', label: 'The Oriental to Sofia and Nish' },
    ],
    bastogi: [
      { kind: 'build', label: 'The Southern Railway down to Calabria' },
      { kind: 'keep', label: 'The Southern Railway', roads: ['eu-southern-italian'], why: 'He founded it.' },
    ],
    moon: [
      { kind: 'dividends', label: 'Seven percent for the North Western', target: 0.07 },
      { kind: 'keep', label: 'The North Western', roads: ['eu-north-western'], why: 'It is the largest company in the world.' },
    ],
    bleichroder: [
      { kind: 'fortune', label: 'The first fortune in Berlin', target: 8_000_000 },
      { kind: 'roads', label: 'The Prussian roads the state will buy', roads: ['eu-cologne-minden', 'eu-berlin-hamburg'], why: 'The state will buy it from him.' },
    ],
    bontoux: [
      { kind: 'roads', label: 'The Rothschilds\' Austrian roads', roads: ['eu-sudbahn', 'eu-staatsbahn'], why: 'It belongs to the Rothschilds.' },
      { kind: 'fortune', label: 'A Catholic bank greater than theirs', target: 4_000_000 },
    ],
  },
};

const RU: Cast = {
  barons: [
    {
      id: 'polyakov', name: 'Samuel Polyakov', born: 1837, color: '#1747a6', cash: 900_000, leaves: 1888, leavesMonth: 4,
      leavesText: 'Samuel Polyakov is dead in St. Petersburg at fifty. He was a postmaster\'s clerk at Orsha and built three thousand versts of railroad, most of it in a hurry.',
      blurb: 'A Jew from Orsha who was a postmaster\'s clerk and is now the railroad king. He builds for the state at so much a verst, faster than anyone, and the embankments show it.',
      aims: { aggression: 0.7, raiding: 0.6, building: 0.95, pooling: 0.4, targets: ['ru-kozlov-voronezh', 'ru-kursk-azov', 'ru-orel-vitebsk'], plans: [['ru-kursk-azov', 'kharkov', 'poltava'], ['ru-kozlov-voronezh', 'voronezh', 'tambov']], summary: 'Wants to build every verst the state will pay for, at his price.' },
    },
    {
      id: 'derviz', name: 'Pavel von Derviz', born: 1826, color: '#8c1d2a', cash: 1_200_000, leaves: 1881, leavesMonth: 6,
      leavesText: 'Pavel von Derviz is dead at Nice, in the castle he built there with a concert hall in it. He made thirty millions out of two concessions and spent much of it on music.',
      blurb: 'A clerk of the Senate who got the concession for the Moscow and Ryazan with his school friend von Meck, sold the shares abroad and kept the money. He is said to have made more out of railroads than anyone in Russia, by building as few of them as possible.',
      aims: { aggression: 0.5, raiding: 0.6, building: 0.5, pooling: 0.7, targets: ['ru-ryazan-kozlov', 'ru-kursk-kiev', 'ru-moscow-ryazan'], summary: 'Wants concessions, and a castle at Nice to spend them in.' },
    },
    {
      id: 'vonmeck', name: 'Karl von Meck', born: 1821, color: '#d08a00', cash: 700_000, leaves: 1876, leavesMonth: 1,
      leavesText: 'Karl von Meck is dead in Moscow. His widow Nadezhda Filaretovna takes the railroads and runs them, and pays a young composer named Tchaikovsky to write music she will not meet him to hear.',
      blurb: 'A Baltic German engineer who worked on the Petersburg and Moscow for twelve hundred rubles a year and built the Moscow and Ryazan with Derviz. He runs it, which Derviz does not.',
      aims: { aggression: 0.4, raiding: 0.35, building: 0.85, pooling: 0.6, targets: ['ru-moscow-ryazan', 'ru-ryazan-kozlov'], plans: [['ru-moscow-ryazan', 'ryazan', 'saransk']], summary: 'Wants the Moscow and Ryazan run well, and carried on to the south.' },
    },
    {
      id: 'bloch', name: 'Jan Bloch', born: 1836, color: '#21862f', cash: 1_000_000, leaves: 1902, leavesMonth: 1,
      leavesText: 'Jan Bloch is dead in Warsaw. He built the Southwestern Railways and then wrote six volumes to prove that the next war would ruin everyone who fought it.',
      blurb: 'A peddler\'s son from Radom, who became a railroad contractor in Warsaw, a Calvinist, and the man who has joined the Kiev, Brest and Odessa lines into one. He has a young assistant named Witte.',
      aims: { aggression: 0.45, raiding: 0.7, building: 0.8, pooling: 0.6, targets: ['ru-kiev-brest', 'ru-odessa-railway', 'ru-warsaw-terespol'], plans: [['ru-kiev-brest', 'vinnitsa', 'odessa']], summary: 'Wants the railroads of the southwest in one company, from Brest to the Black Sea.' },
    },
    {
      id: 'kronenberg', name: 'Leopold Kronenberg', born: 1812, color: '#0e7c86', cash: 800_000, leaves: 1878, leavesMonth: 4,
      leavesText: 'Leopold Kronenberg is dead in Warsaw. He sold tobacco and sugar, founded the Warsaw Commercial Bank, and was told by the Tsar that Poland would be free when he had paid for it.',
      blurb: 'The richest man in Warsaw, a Lutheran of Jewish birth who has the tobacco monopoly, the sugar works, a bank and the Warsaw and Terespol. He has backed the Polish rising and the Russian loans, both.',
      aims: { aggression: 0.35, raiding: 0.5, building: 0.6, pooling: 0.7, targets: ['ru-warsaw-terespol', 'ru-warsaw-vienna'], plans: [['ru-warsaw-terespol', 'warsaw', 'lublin']], summary: 'Wants the railroads of Poland in Polish hands.' },
    },
    {
      id: 'mamontov', name: 'Savva Mamontov', born: 1841, color: '#7a3fa0', cash: 800_000, leaves: 1899, leavesMonth: 9,
      leavesText: 'Savva Mamontov has been arrested and taken to the Taganka. He lent the Yaroslavl road\'s money to his own ironworks, and the ironworks had none.',
      broke: { spared: 'Savva Mamontov has found the money for the Yaroslavl road\'s coupons and is back at Abramtsevo with his painters.', dies: 1918, month: 4, text: 'Savva Mamontov is dead in Moscow. The painters he kept have become famous, and he was poor at the end.' },
      blurb: 'A brandy farmer\'s son who studied singing in Milan and has the Moscow and Yaroslavl from his father. He keeps an opera, a colony of painters at Abramtsevo, and a railroad that is to go to Archangel.',
      aims: { aggression: 0.4, raiding: 0.45, building: 0.9, pooling: 0.5, targets: ['ru-yaroslavl-railway', 'ru-rybinsk-bologoye'], plans: [['ru-yaroslavl-railway', 'yaroslavl', 'kostroma']], summary: 'Wants a railroad to the White Sea, and the painters paid.' },
    },
    {
      id: 'gubonin', name: 'Pyotr Gubonin', born: 1825, color: '#4a6b2a', cash: 600_000, leaves: 1894, leavesMonth: 4,
      leavesText: 'Pyotr Gubonin is dead at Gurzuf. He was born a serf and laid half the embankments south of Moscow with his own crews.',
      blurb: 'A serf\'s son who began as a stonemason and became the greatest contractor in Russia. He has built for Derviz and for Polyakov and means to build for himself.',
      aims: { aggression: 0.55, raiding: 0.65, building: 0.85, pooling: 0.4, targets: ['ru-moscow-kursk', 'ru-kursk-kiev', 'ru-baltic'], summary: 'Wants a railroad of his own after building so many for others.' },
    },
  ],
  held: {
    'kozlov-voronezh': { baron: 'polyakov', control: 'Samuel Polyakov', insiders: 0.35 },
    'kursk-azov': { baron: 'polyakov', control: 'Samuel Polyakov', insiders: 0.35 },
    'ryazan-kozlov': { baron: 'derviz', control: 'Pavel von Derviz', insiders: 0.3 },
    'kursk-kiev': { baron: 'derviz', control: 'Pavel von Derviz', insiders: 0.25 },
    'moscow-ryazan': { baron: 'vonmeck', control: 'Karl von Meck', insiders: 0.3 },
    'kiev-brest': { baron: 'bloch', control: 'Jan Bloch', insiders: 0.3 },
    'warsaw-terespol': { baron: 'kronenberg', control: 'Leopold Kronenberg', insiders: 0.3 },
    'yaroslavl-railway': { baron: 'mamontov', control: 'Savva Mamontov', insiders: 0.35 },
  },
  aims: {
    polyakov: [
      { kind: 'build', label: 'Every verst the state will pay for' },
      { kind: 'fortune', label: 'A fortune in railroads and banks', target: 4_000_000 },
    ],
    derviz: [
      { kind: 'fortune', label: 'Thirty millions and a castle at Nice', target: 4_000_000 },
      { kind: 'keep', label: 'The Ryazan and Kozlov', roads: ['ru-ryazan-kozlov'], why: 'It is his concession.' },
    ],
    vonmeck: [
      { kind: 'build', label: 'The Moscow and Ryazan carried on to the south' },
      { kind: 'dividends', label: 'A road that pays its shareholders', target: 0.06 },
    ],
    bloch: [
      { kind: 'roads', label: 'The Southwestern Railways in one company', roads: ['ru-kiev-brest', 'ru-odessa-railway'], why: 'It belongs in the Southwestern Railways.' },
      { kind: 'build', label: 'A line from Kiev to the Black Sea' },
    ],
    kronenberg: [
      { kind: 'keep', label: 'The Warsaw and Terespol', roads: ['ru-warsaw-terespol'], why: 'It is the railroad of Warsaw.' },
      { kind: 'roads', label: 'The Warsaw and Vienna in Polish hands', roads: ['ru-warsaw-vienna'], why: 'It is the railroad of Poland.' },
    ],
    mamontov: [
      { kind: 'build', label: 'The Yaroslavl road to the north' },
      { kind: 'keep', label: 'His father\'s railroad', roads: ['ru-yaroslavl-railway'], why: 'It was his father\'s.' },
    ],
    gubonin: [
      { kind: 'roads', label: 'A railroad of his own', roads: ['ru-moscow-kursk', 'ru-baltic'], why: 'He built it for somebody else.' },
      { kind: 'fortune', label: 'More than the men he built for', target: 2_500_000 },
    ],
  },
};

const IN: Cast = {
  barons: [
    {
      id: 'tata', name: 'Jamsetji Tata', born: 1839, color: '#1747a6', cash: 900_000, leaves: 1904, leavesMonth: 5, heir: 'dorabji',
      leavesText: 'Jamsetji Tata is dead at Bad Nauheim. He leaves the Empress Mills, the Taj Mahal Hotel, and plans for a steelworks, a power station in the Ghats and a university of science.',
      blurb: 'A Parsi priest\'s son who made money in the Abyssinian war and the China trade. He has built a cotton mill at Nagpur among the cotton fields, and means to give India iron, steel and electric power.',
      aims: { aggression: 0.3, raiding: 0.3, building: 0.7, pooling: 0.6, targets: ['in-great-indian-peninsula', 'in-bombay-baroda'], summary: 'Wants India to make its own cloth, steel and power, and wants to make them first.' },
    },
    {
      id: 'dorabji', name: 'Dorabji Tata', born: 1859, color: '#1747a6', cash: 1_200_000, heirOf: 'tata', arrives: 1904, arrivesMonth: 5,
      blurb: 'Jamsetji\'s elder son, educated at Cambridge, who rode through the jungles of the Central Provinces looking for iron ore for his father.',
      aims: { aggression: 0.35, raiding: 0.35, building: 0.7, pooling: 0.6, targets: ['in-east-indian', 'in-great-indian-peninsula'], summary: 'Wants his father\'s steelworks built, and the railroads to buy its rails.' },
    },
    {
      id: 'petit', name: 'Dinshaw Petit', born: 1823, color: '#8c1d2a', cash: 1_000_000, leaves: 1901, leavesMonth: 5,
      leavesText: 'Sir Dinshaw Petit, first baronet, is dead in Bombay. He built six mills and gave away more than any man in the Presidency.',
      blurb: 'A Parsi shipping clerk\'s son who became the first mill king of Bombay. He owns six mills and a baronetcy, and is on the board of everything else.',
      aims: { aggression: 0.3, raiding: 0.5, building: 0.4, pooling: 0.8, targets: ['in-bombay-baroda', 'in-great-indian-peninsula'], plans: [['in-bombay-baroda', 'baroda', 'ratlam']], summary: 'Wants the railroads to carry Bombay\'s cloth cheaply, and a seat on their boards.' },
    },
    {
      id: 'roychand', name: 'Premchand Roychand', born: 1831, color: '#d08a00', cash: 700_000, leaves: 1906, leavesMonth: 8,
      leavesText: 'Premchand Roychand, the Cotton King, is dead in Bombay at seventy-four. He ruined the city in 1865 and gave it a clock tower afterward.',
      blurb: 'A Jain broker who in the American war made the whole of Bombay buy shares in land reclamations, and in 1865 made it sell them. He has paid his debts and founded the Native Share and Stock Brokers\' Association.',
      aims: { aggression: 0.7, raiding: 0.9, building: 0.3, pooling: 0.3, targets: ['in-bombay-baroda', 'in-south-indian', 'in-madras-railway'], summary: 'Wants a rising market, and a share in whatever is rising.' },
    },
    {
      id: 'sassoon', name: 'Jacob Sassoon', born: 1844, color: '#21862f', cash: 1_100_000, leaves: 1916, leavesMonth: 10,
      leavesText: 'Sir Jacob Sassoon is dead in Bombay. He had the largest group of mills in India and gave the city its library and a school.',
      blurb: 'A grandson of David Sassoon of Baghdad, of the house that sells opium to China and cotton to Lancashire. He runs E. D. Sassoon and Company from Bombay and is building mills faster than anyone.',
      aims: { aggression: 0.4, raiding: 0.65, building: 0.4, pooling: 0.7, targets: ['in-bombay-baroda', 'in-sind-punjab-delhi', 'in-great-indian-peninsula'], summary: 'Wants the cotton of the interior brought to his mills cheaply.' },
    },
    {
      id: 'mookerjee', name: 'Rajendra Nath Mookerjee', born: 1854, color: '#0e7c86', cash: 400_000, arrives: 1892, arrivesMonth: 2, debut: 'found',
      arrivesText: 'Rajendra Nath Mookerjee, who built the waterworks of Allahabad and Lucknow, has gone into partnership with Thomas Acquin Martin. Martin and Company will build light railways in Bengal, out of district money and their own.',
      blurb: 'A Bengali engineer who never finished college, and has built more waterworks than anyone in India. He and Mr. Martin mean to put a light railway into every district of Bengal.',
      aims: { aggression: 0.3, raiding: 0.3, building: 0.95, pooling: 0.6, targets: ['in-eastern-bengal', 'in-tirhut', 'in-northern-bengal'], summary: 'Wants a light railway in every district of Bengal, built by Indians.' },
    },
  ],
  held: {
    // The Baroda company is floated in London, but the Bombay men on its board hold the biggest block in India, and Petit leads them.
    'bombay-baroda': { baron: 'petit', control: 'The Bombay board, led by Dinshaw Petit', insiders: 0.2 },
  },
  aims: {
    tata: [
      { kind: 'fortune', label: 'A steelworks for India', target: 3_000_000 },
      { kind: 'roads', label: 'The railroads that will buy Indian rails', roads: ['in-great-indian-peninsula'], why: 'It will buy rails made in India.' },
    ],
    dorabji: [
      { kind: 'fortune', label: 'His father\'s steelworks built', target: 4_000_000 },
      { kind: 'dividends', label: 'A dividend for the Indian shareholders', target: 0.06 },
    ],
    petit: [
      { kind: 'roads', label: 'A seat on the Bombay boards', roads: ['in-bombay-baroda'], why: 'It carries Bombay\'s cloth.' },
      { kind: 'dividends', label: 'Six percent, honestly earned', target: 0.06 },
    ],
    roychand: [
      { kind: 'fortune', label: 'Another fortune, kept this time', target: 2_000_000 },
      { kind: 'roads', label: 'Whatever is rising on Dalal Street', roads: ['in-south-indian', 'in-madras-railway'], why: 'Its shares are rising.' },
    ],
    sassoon: [
      { kind: 'roads', label: 'The cotton lines to Bombay', roads: ['in-bombay-baroda', 'in-sind-punjab-delhi'], why: 'It carries cotton to his mills.' },
      { kind: 'fortune', label: 'The largest mills in India', target: 3_500_000 },
    ],
    mookerjee: [
      { kind: 'roads', label: 'The light lines of Bengal', roads: ['in-eastern-bengal', 'in-tirhut'], why: 'Bengal should have built it.' },
      { kind: 'fortune', label: 'A firm as large as the English ones', target: 1_500_000 },
    ],
  },
};

const CN: Cast = {
  barons: [
    {
      id: 'sheng', name: 'Sheng Hsuan-huai', born: 1844, color: '#1747a6', cash: 1_200_000, leaves: 1916, leavesMonth: 4,
      leavesText: 'Sheng Hsuan-huai is dead in Shanghai at seventy-two. He built China\'s railroads, telegraphs, steamers, steelworks and first bank, and his plan to take the railroads from the provinces brought down the dynasty.',
      blurb: 'Li Hung-chang\'s man for business, who runs the China Merchants\' steamers, the telegraphs, the Hanyang ironworks and the Imperial Bank. He is director-general of railways, and means them all to be the Throne\'s, which is to say his.',
      aims: { aggression: 0.6, raiding: 0.7, building: 0.85, pooling: 0.5, targets: ['cn-peking-hankow', 'cn-pingsiang-railway', 'cn-shanghai-nanking', 'cn-canton-samshui'], plans: [['cn-pingsiang-railway', 'changsha', 'hankow'], ['cn-peking-hankow', 'hankow', 'changsha']], summary: 'Wants a trunk line from Peking to Canton, under the Throne and himself.' },
    },
    {
      id: 'liang', name: 'Liang Shih-yi', born: 1869, color: '#8c1d2a', cash: 600_000, arrives: 1906, arrivesMonth: 4,
      arrivesText: 'Liang Shih-yi, a Cantonese scholar who came first in the examinations and was failed for having the Emperor\'s name, is head of the Railway General Bureau. Yuan Shih-kai trusts him, and he means the railroads to make money for the government and for its friends.',
      takesOver: { railroad: 'cn-north-china', from: 'board', year: 1907, month: 3, text: 'Liang Shih-yi\'s Railway Bureau has the Imperial Railways of North China in hand. Its earnings will go into his new Bank of Communications.' },
      blurb: 'Called the God of Wealth by those who owe him and by those he owes. He has the railroads, the posts and the telegraphs, and a bank to keep their money in.',
      aims: { aggression: 0.55, raiding: 0.8, building: 0.6, pooling: 0.5, targets: ['cn-north-china', 'cn-peking-hankow', 'cn-pienlo'], summary: 'Wants the railroads\' earnings in his bank, and the railroads with them.' },
    },
    {
      id: 'keswick', name: 'Henry Keswick', born: 1870, color: '#d08a00', cash: 1_500_000, leaves: 1928, leavesMonth: 4,
      leavesText: 'Henry Keswick is dead. He ran Jardine, Matheson in Shanghai and the British and Chinese Corporation, and sat for Epsom in the Commons.',
      blurb: 'A taipan of Jardine, Matheson and Company, the house that sold opium and now sells railroads. The British and Chinese Corporation has the Shanghai and Nanking, and an eye on everything south of the Yangtze.',
      aims: { aggression: 0.5, raiding: 0.6, building: 0.75, pooling: 0.7, targets: ['cn-shanghai-nanking', 'cn-canton-samshui'], plans: [['cn-shanghai-nanking', 'shanghai', 'hangchow'], ['cn-shanghai-nanking', 'hangchow', 'ningpo']], summary: 'Wants the railroads of the Yangtze delta built with British money, for British trade.' },
    },
    {
      id: 'zhang', name: 'Chang Chien', born: 1853, color: '#21862f', cash: 500_000, leaves: 1926, leavesMonth: 8,
      leavesText: 'Chang Chien is dead at Nantung, which he built. He came first in the palace examinations and then opened a cotton mill, and both of them surprised everyone.',
      blurb: 'The top scholar of the empire in 1894, who went home to Nantung and built a cotton mill, then a shipping line, a normal school, a museum and a town. He believes China will be saved by industry, and is the industry.',
      aims: { aggression: 0.25, raiding: 0.35, building: 0.7, pooling: 0.7, targets: ['cn-shanghai-nanking'], summary: 'Wants Kiangsu\'s railroads built by Chinese shareholders, and China saved by them.' },
    },
    {
      id: 'yu', name: 'Yu Hsia-ching', born: 1867, color: '#0e7c86', cash: 700_000,
      blurb: 'A Ningpo man who came to Shanghai as an apprentice in a dye shop and became comprador to the Netherlands bank. He has a steamer line, a seat on every guild and a voice in the Settlement.',
      aims: { aggression: 0.5, raiding: 0.75, building: 0.4, pooling: 0.6, targets: ['cn-shanghai-nanking', 'cn-pienlo', 'cn-shantung-railway'], summary: 'Wants the railroads in Chinese hands, and Ningpo men on their boards.' },
    },
    {
      id: 'rong', name: 'Jung Tsung-ching', born: 1873, color: '#7a3fa0', cash: 400_000, arrives: 1912, arrivesMonth: 6,
      arrivesText: 'The Jung brothers of Wusih, who own a flour mill, have opened another and a cotton mill besides. They are said to be buying everything in the Yangtze valley that has a chimney.',
      blurb: 'A moneychanger\'s apprentice from Wusih, who with his brother will be king of flour and of cotton. He builds a mill with the profits of the last before it is finished.',
      aims: { aggression: 0.45, raiding: 0.6, building: 0.5, pooling: 0.5, targets: ['cn-shanghai-nanking', 'cn-peking-hankow'], summary: 'Wants the wheat and cotton of the valley carried to his mills.' },
    },
    {
      id: 'goto-shinpei', name: 'Goto Shinpei', born: 1857, color: '#4a6b2a', cash: 1_000_000, arrives: 1906, arrivesMonth: 11,
      arrivesText: 'Goto Shinpei, the doctor who ran Formosa for the Japanese, is president of the new South Manchuria Railway Company. It has the line the Russians lost, its coal mines and a strip of land on each side, and it is to be the Japanese East India Company.',
      takesOver: { railroad: 'cn-south-manchuria', from: 'board', year: 1906, month: 11, text: 'The South Manchuria Railway Company takes over the line from Dairen to Changchun, with Goto Shinpei as its president.' },
      blurb: 'A doctor who became Japan\'s governor of Formosa and built it railroads, opium monopolies and a police. He has plans the size of continents, and people call him the Big Wind.',
      aims: { aggression: 0.75, raiding: 0.7, building: 0.85, pooling: 0.3, targets: ['cn-south-manchuria', 'cn-chinese-eastern', 'cn-north-china'], plans: [['cn-south-manchuria', 'changchun', 'kirin'], ['cn-south-manchuria', 'mukden', 'antung']], summary: 'Wants Manchuria run by the railroad, and the railroad run from Tokyo.' },
    },
  ],
  held: {
    'peking-hankow': { baron: 'sheng', control: 'Sheng Hsuan-huai, for the Throne', insiders: 0.4 },
    'pingsiang-railway': { baron: 'sheng', control: 'Sheng Hsuan-huai, for the Hanyang works', insiders: 0.5 },
    'shanghai-nanking': { baron: 'keswick', control: 'The British and Chinese Corporation', insiders: 0.35 },
  },
  aims: {
    sheng: [
      { kind: 'through', label: 'A trunk line from Peking to the Yangtze and beyond', from: 'peking', to: 'changsha' },
      { kind: 'build', label: 'The line from Hankow to Changsha' },
    ],
    liang: [
      { kind: 'roads', label: 'The government railroads in his bureau', roads: ['cn-north-china', 'cn-peking-hankow'], why: 'Its earnings belong in his bank.' },
      { kind: 'fortune', label: 'The God of Wealth', target: 3_000_000 },
    ],
    keswick: [
      { kind: 'build', label: 'The line from Shanghai to Hangchow and Ningpo' },
      { kind: 'keep', label: 'The Shanghai and Nanking', roads: ['cn-shanghai-nanking'], why: 'British money built it.' },
    ],
    zhang: [
      { kind: 'dividends', label: 'Something for the shareholders of Kiangsu', target: 0.06 },
      { kind: 'fortune', label: 'Industry enough to save China', target: 1_500_000 },
    ],
    yu: [
      { kind: 'roads', label: 'Chinese railroads in Chinese hands', roads: ['cn-shanghai-nanking', 'cn-shantung-railway'], why: 'Foreigners own it.' },
      { kind: 'fortune', label: 'The first fortune of Shanghai', target: 2_000_000 },
    ],
    rong: [
      { kind: 'fortune', label: 'King of flour and of cotton', target: 1_500_000 },
      { kind: 'roads', label: 'The line that carries wheat to Wusih', roads: ['cn-shanghai-nanking'], why: 'It runs past his mills.' },
    ],
    'goto-shinpei': [
      { kind: 'keep', label: 'The South Manchuria Railway', roads: ['cn-south-manchuria'], why: 'Japan won it in the war.' },
      { kind: 'build', label: 'The South Manchuria Railway to Kirin and Korea' },
    ],
  },
};

/** A cast with its town ids written as the map writes them, under the map's prefix. */
function placed(c: Cast, prefix: string): Cast {
  const at = (t: string) => (t.startsWith(`${prefix}-`) ? t : `${prefix}-${t}`);
  const barons = c.barons.map((b) => (b.aims?.plans ? { ...b, aims: { ...b.aims, plans: b.aims.plans.map(([r, from, to]) => [r, at(from), at(to)] as [string, string, string]) } } : b));
  const aims = Object.fromEntries(Object.entries(c.aims).map(([id, list]) => [id, list.map((o) => ({ ...o, ...(o.from ? { from: at(o.from) } : {}), ...(o.to ? { to: at(o.to) } : {}) }))]));
  return { ...c, barons, aims };
}

export const WORLD_CASTS: Record<string, Cast> = { [SOUTH_AMERICA]: placed(SA, 'sa'), [EUROPE]: placed(EU, 'eu'), [RUSSIA]: placed(RU, 'ru'), [INDIA]: placed(IN, 'in'), [CHINA]: placed(CN, 'cn') };

/** What the men of each map are after, for objectivesBook.ts. */
export const WORLD_AIMS: Record<string, Record<string, Objective[]>> = Object.fromEntries(Object.entries(WORLD_CASTS).map(([id, c]) => [id, c.aims]));
