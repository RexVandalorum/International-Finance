// The men a charter has to get past on the world maps. Invented, as the
// American ones are, from the given names and family names of each country.

import type { Ancestry } from '../portraitCatalog';

interface NamePool {
  given: string[];
  family: string[];
  /** The family name comes first. */
  familyFirst?: boolean;
}

const list = (s: string) => s.split(' ');

const POOLS = {
  spanish: { given: list('Manuel José Domingo Bartolomé Eduardo Federico Ramón Tomás Joaquín Mariano'), family: list('Aldunate Quiroga Echeverri Montt Urquiza Pizarro Balcarce Olavide Zañartu Ibarra Cevallos Rengifo Arosemena Lavalle') },
  portuguese: { given: list('João Antônio Joaquim Francisco Pedro Rodrigo Prudente Honório Luís Bento'), family: list('Paranhos Cavalcanti Mascarenhas Pestana Nogueira Vergueiro Tavares Rebouças Queirós Macedo Monteiro Barreto Coutinho Sampaio') },
  british: { given: list('Hartley Augustus Frederick Edmund Horace Percival Arthur Reginald Cuthbert Lionel'), family: list('Pembroke Thring Ormerod Fanshawe Colebrooke Trevelyan Wedderburn Strachey Mainwaring Halliday Lyall Temperley Grenfell Cotton') },
  irish: { given: list('Daniel Patrick Terence Michael Fergus Cornelius Denis Hugh Maurice Dermot'), family: list('Mahony Costigan Redington Sexton Kinsella Blennerhassett Tighe Gilhooly Tallon Brannigan Harrington Lysaght') },
  french: { given: list('Émile Auguste Jules Hippolyte Edmond Gustave Léon Armand Théophile Eugène'), family: list('Delacourt Mauvoisin Bertrand Lefranc Chassagne Duvernoy Rouvier Peyrat Vauquelin Marchand Gaillard Boissy Tirard Lamoureux') },
  belgian: { given: list('Jules Charles Auguste Victor Alphonse Barthélemy Edmond Prosper'), family: list('Vandenpeereboom Dechamps Malou Lambermont Delvaux Tesch Orban Lippens Wauters Nothomb') },
  dutch: { given: list('Willem Pieter Jan Cornelis Hendrik Gerrit Adriaan Dirk Jacob Klaas'), family: ['van der Meer', 'de Graaf', 'van Houten', 'Kuyper', 'Blussé', 'van Rees', 'Heemskerk', 'de Vries', 'Bosch', 'van Lynden'] },
  german: { given: list('Albrecht Otto Friedrich Heinrich Wilhelm Leopold Ludwig Karl Hermann Rudolf'), family: ['von Maltzahn', 'Hammacher', 'von Kardorff', 'Miquel', 'von Itzenplitz', 'Delbrück', 'von Puttkamer', 'Windthorst', 'Kanitz', 'Brentano', 'von Thielen', 'Schrader'] },
  scandinavian: { given: list('Lars Nils Johan Carl Anders Christian Gustaf Erik Mads Oluf'), family: list('Lindström Ekman Bergh Hagerup Mannerskantz Estrup Tersmeden Sverdrup Boström Nordenfelt Krag Themptander Holst Dahlgren') },
  swiss: { given: list('Alfred Emil Louis Numa Jakob Josef Heinrich Karl'), family: list('Escher Welti Stämpfli Ruchonnet Schenk Zemp Droz Hammer Challet Bavier') },
  italian: { given: list('Giuseppe Agostino Francesco Silvio Quintino Luigi Carlo Benedetto Cesare Stefano'), family: list('Spaventa Baccarini Genala Correnti Saracco Zanardelli Peruzzi Lanzara Minervini Castagnola Ricotti Gadda') },
  austrian: { given: list('Leopold Eduard Ignaz Felix Alois Kasimir Franz Anton Josef Ferdinand'), family: ['von Chlumecky', 'Pražák', 'von Pino', 'Dunajewski', 'Rieger', 'von Plener', 'Herbst', 'Czedik', 'von Wittek', 'Bilinski'] },
  hungarian: { given: list('Kálmán Gábor István Ágoston Béla Gyula László Miklós'), family: list('Baross Szapáry Trefort Wenckheim Lónyay Szlávy Péchy Tisza Kemény Ordódy') },
  russian: { given: list('Konstantin Pavel Vladimir Sergei Mikhail Ivan Apollon Nikolai Dmitri Alexei'), family: list('Posyet Bobrinsky Krivoshein Chevkin Melnikov Gübbenet Timashev Zelenoy Khilkov Obolensky Saburov Tatishchev Lanskoy Vorontsov') },
  polish: { given: list('Leopold Kazimierz Zygmunt Stanisław Aleksander Jan Tadeusz Władysław'), family: list('Zamoyski Wielopolski Goluchowski Potocki Lubomirski Ostrowski Mycielski Badeni Dzieduszycki Skarbek') },
  baltic: { given: list('Georg Alexander Konrad Otto Reinhold Magnus Eduard Woldemar'), family: ['von Oettingen', 'von Lieven', 'von Keyserling', 'von Bock', 'von Sivers', 'von Medem', 'von Wolff', 'von Stryk'] },
  romanian: { given: list('Ion Dimitrie Lascăr Petre Nicolae Vasile Gheorghe Constantin'), family: list('Brătianu Sturdza Catargiu Carp Lahovary Stătescu Ghica Văcărescu Cantacuzino') },
  serbian: { given: list('Jovan Nikola Milan Sava Dragutin Petar Stojan Kosta'), family: list('Marinović Pirotić Garašanin Gruić Novaković Bogićević Vujić Avakumović') },
  bulgarian: { given: list('Stefan Dimitar Petko Konstantin Todor Ivan Grigor Racho'), family: list('Karavelov Grekov Stoilov Nachovich Belinov Petrov Tonchev Slaveykov') },
  greek: { given: list('Charilaos Theodoros Dimitrios Epaminondas Alexandros Leonidas Sotirios Andreas'), family: list('Deligiorgis Rallis Voulgaris Zaimis Koumoundouros Soutsos Theotokis Mavromichalis') },
  ottoman: { given: list('Ahmed Mehmed Hasan Mahmud Edhem Raif Zihni Kâmil Safvet Nuri'), family: ['Pasha', 'Bey', 'Efendi'] },
  bengali: { given: ['Sir Surendra', 'Rai Bahadur Mohini', 'Sir Romesh', 'Nawab Abdul', 'Babu Rajendra', 'Sir Ashutosh'], family: list('Mookerjee Latif Mitter Bose Tagore Chatterjee') },
  indian: { given: ['Diwan Raghunath', 'Raja Madhava', 'Rao Bahadur Dinkar', 'Pandit Suraj', 'Diwan Kirpa', 'Nawab Mehdi', 'Sirdar Partab', 'Rai Mannu'], family: list('Rao Singh Khan Ram Lal Narayan Ali Prasad') },
  sinhalese: { given: list('Solomon James Charles Harry Frederick William'), family: list('Dias Obeyesekere Lorenz Alwis Ferguson Dornhorst') },
  chinese: { given: list('Chih-tung K\'un-yi Shih-k\'ai Hsüan-huai T\'ing-fang Ping-chang Erh-feng Shih-ch\'ang Yü-lin Tsu-t\'ung Fu-ch\'eng Jen-chün'), family: list('Chang Liu Shen Hsü T\'ang Wang Chao Li Ts\'en Ch\'en Feng Lu Sun Hu'), familyFirst: true },
  mongol: { given: ['Prince Gungsang', 'Prince Tögüs', 'Prince Dorji', 'Prince Amarjin', 'Prince Bayan', 'Prince Khandu'], family: list('Norbu Temur Rabdan Wangchuk Bator') },
  korean: { given: list('Pom-chin Yong-ik Ha-yong Che-sun Wan-yong Chae-kuk'), family: list('Yi Kim Min Pak Cho Han'), familyFirst: true },
  japanese: { given: list('Kinji Shimpei Taro Kentaro Sakuzo Naojiro'), family: list('Hasegawa Nitta Iwai Sakuma Uchida Matsuki') },
  // Men of Satsuma, Choshu, Hizen and Tosa, for the home islands.
  japanAtHome: { given: list('Michitsune Tsunetomo Yasukazu Sadakiyo Hisamitsu Naomasa Kagenori Tokihira Nagayoshi Morikata Chikanori Takatoshi'), family: list('Kabayama Mishimura Funagoe Sekiguchi Kagawa Iwamura Tatebe Nomoto Orita Harada Kiyosu Nagayama Watanuki Adachi Minagawa Shirane'), familyFirst: true },
} satisfies Record<string, NamePool>;

type People = keyof typeof POOLS;

/** Whose names the officials of a state bear, by map. Those not listed bear the first. */
const WHOSE: Record<string, { most: People; states: Partial<Record<People, string[]>> }> = {
  'world-south-america': {
    most: 'portuguese',
    states: { spanish: ['Argentina', 'Uruguay', 'Paraguay', 'Chile', 'Bolivia', 'Peru', 'Ecuador', 'Colombia', 'Venezuela'], british: ['British Guiana'], dutch: ['Dutch Guiana'] },
  },
  'world-europe': {
    most: 'german',
    states: {
      british: ['Great Britain'], irish: ['Ireland'], french: ['France'], spanish: ['Spain'], portuguese: ['Portugal'], belgian: ['Belgium'], dutch: ['Netherlands'],
      scandinavian: ['Denmark', 'Sweden', 'Norway'], swiss: ['Switzerland'], italian: ['Italy'], austrian: ['Austria'], hungarian: ['Hungary'], russian: ['Russia'],
      romanian: ['Romania'], serbian: ['Serbia'], bulgarian: ['Bulgaria'], greek: ['Greece'], ottoman: ['Ottoman Empire'],
    },
  },
  'world-russia': { most: 'russian', states: { scandinavian: ['Finland'], baltic: ['Baltic Provinces'], german: ['Germany'], polish: ['Austria'] } },
  'world-india': { most: 'british', states: { bengali: ['Bengal'], indian: ['Kashmir', 'Rajputana', 'Central India', 'Hyderabad', 'Mysore'], sinhalese: ['Ceylon'] } },
  'japan-1881': { most: 'japanAtHome', states: {} },
  'world-china': { most: 'chinese', states: { mongol: ['Mongolia'], korean: ['Korea'], japanese: ['Formosa'], french: ['Tonkin'] } },
};

function peopleOf(scenarioId: string, state: string): People {
  const by = WHOSE[scenarioId];
  return by ? (Object.keys(by.states) as People[]).find((k) => by.states[k]!.includes(state)) ?? by.most : 'british';
}

/** Where a people's faces are not European ones. */
const FACES: Partial<Record<People, readonly Ancestry[]>> = {
  ottoman: ['Middle Eastern'], bengali: ['South Asian'], indian: ['South Asian'], sinhalese: ['South Asian'],
  chinese: ['East Asian'], mongol: ['East Asian'], korean: ['East Asian'], japanese: ['East Asian'], japanAtHome: ['East Asian'],
};

/** The faces that go with the names of a state's officials, on the maps that have such names. */
export function officialFaces(scenarioId: string, state: string): readonly Ancestry[] | undefined {
  return WHOSE[scenarioId] ? FACES[peopleOf(scenarioId, state)] ?? ['European'] : undefined;
}

/** One of the names a state's officials might bear, for any roll from 0 up to 1. */
export function officialName(scenarioId: string, state: string, roll: number): string {
  const people = peopleOf(scenarioId, state);
  const pool: NamePool = POOLS[people];
  const n = Math.floor(roll * pool.given.length * pool.family.length);
  const family = pool.family[n % pool.family.length]!;
  const given = pool.given[Math.floor(n / pool.family.length)]!;
  return pool.familyFirst ? `${family} ${given}` : `${given} ${family}`;
}
