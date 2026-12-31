import type { Ancestry } from './portraitCatalog';

// Where the men who fill a road's offices, its agencies and the legislature's
// benches came from. A man's origin picks his name and his painted face
// together, so the two always fit each other, and the mix of origins
// follows the scenario's region and the decade (few Irish or German names in
// an 1840 boardroom, more by the 1870s, carpetbaggers and a handful of freedmen
// in the Reconstruction South). Cosmetic only: no effect on play.

export type Origin =
  | 'yankee' | 'knickerbocker' | 'pennDutch' | 'scotsIrish' | 'southern'
  | 'irish' | 'german' | 'jewish' | 'scandinavian' | 'freedman'
  | 'english' | 'scottish'
  // Germans at home, who spell their names the German way.
  | 'reichGerman' | 'nobleGerman' | 'jewishGerman'
  // And Japanese, whose family names come first.
  | 'japanese'
  // The maps of the wider world.
  | 'hispanic' | 'brazilian' | 'french' | 'italian' | 'russian' | 'polish' | 'russianJewish' | 'indian' | 'parsi' | 'indianMuslim' | 'chinese';

interface OriginSpec {
  first: readonly string[];
  last: readonly string[];
  /** Portrait catalog ancestries a man of this origin may wear. */
  faces: readonly Ancestry[];
  /** Share of men who sign with a middle initial. */
  initial: number;
  /** The family name comes first. */
  familyFirst?: boolean;
}

export const ORIGINS: Record<Origin, OriginSpec> = {
  yankee: {
    first: ['Horace', 'Silas', 'Ezra', 'Josiah', 'Amos', 'Elihu', 'Thaddeus', 'Cyrus', 'Hiram', 'Gideon', 'Ambrose', 'Lucius', 'Erastus', 'Zenas', 'Orrin', 'Rufus',
      'Abijah', 'Alonzo', 'Asa', 'Calvin', 'Chauncey', 'Darius', 'Ebenezer', 'Eli', 'Elisha', 'Enoch', 'Ephraim', 'Ezekiel', 'Hezekiah', 'Jabez', 'Jared', 'Jedediah',
      'Leander', 'Lemuel', 'Levi', 'Nathaniel', 'Obadiah', 'Oliver', 'Philander', 'Phineas', 'Reuben', 'Roswell', 'Seth', 'Sylvester', 'Truman', 'Warren', 'Zebulon', 'Franklin'],
    last: ['Whitcomb', 'Pettibone', 'Haskell', 'Brainerd', 'Starkweather', 'Coffin', 'Thayer', 'Loomis', 'Bassett', 'Prentiss', 'Ruggles', 'Dunham', 'Sprague', 'Wadsworth', 'Kimball',
      'Ainsworth', 'Babcock', 'Bigelow', 'Blanchard', 'Bowditch', 'Brewster', 'Buckingham', 'Bulkeley', 'Chittenden', 'Converse', 'Crane', 'Cutler', 'Delano', 'Dwight', 'Eastman',
      'Fairbanks', 'Fessenden', 'Gaylord', 'Goodhue', 'Griswold', 'Hammond', 'Hitchcock', 'Hollister', 'Hotchkiss', 'Huntoon', 'Ingersoll', 'Kellogg', 'Ketcham', 'Lathrop',
      'Livermore', 'Mallory', 'Merriam', 'Munson', 'Northrup', 'Olmsted', 'Peabody', 'Phelps', 'Pomeroy', 'Sedgwick', 'Shattuck', 'Stoddard', 'Talcott', 'Wolcott', 'Woodbury'],
    faces: ['European'], initial: 0.45,
  },
  knickerbocker: {
    first: ['Cornelius', 'Abraham', 'Gerrit', 'Peter', 'Isaac', 'Stephen', 'Philip', 'Hendrick', 'Jacobus', 'John', 'Nicholas', 'Garret', 'Rutger', 'Jeremiah', 'Martin', 'Egbert'],
    last: ['Van Alstyne', 'Van Rensselaer', 'Schermerhorn', 'Brinckerhoff', 'Ten Eyck', 'Van Wyck', 'Bogardus', 'Onderdonk', 'Vanderpoel', 'Suydam', 'Hasbrouck', 'De Witt',
      'Polhemus', 'Van Vechten', 'Wyckoff', 'Bleecker', 'Quackenbush', 'Van Dyck', 'Hoes', 'Staats'],
    faces: ['European'], initial: 0.45,
  },
  pennDutch: {
    first: ['Jacob', 'Matthias', 'Henry', 'Conrad', 'Daniel', 'Abraham', 'Samuel', 'Peter', 'Frederick', 'Christian', 'Jonas', 'Michael', 'Isaac', 'Adam', 'Benjamin', 'Levi'],
    last: ['Hostetter', 'Shoemaker', 'Landis', 'Brubaker', 'Stauffer', 'Kauffman', 'Zimmerman', 'Snyder', 'Musselman', 'Witmer', 'Rohrer', 'Baer', 'Eby', 'Bowman',
      'Hershberger', 'Garber', 'Funk', 'Royer', 'Weidman', 'Gingrich'],
    faces: ['European'], initial: 0.4,
  },
  scotsIrish: {
    first: ['Andrew', 'James', 'Robert', 'Samuel', 'Hugh', 'William', 'Alexander', 'Archibald', 'John', 'Thomas', 'Matthew', 'David', 'Moses', 'Joseph', 'Ephraim', 'Ezekiel'],
    last: ['McCandless', 'McKeever', 'Patterson', 'Calhoun', 'Crawford', 'McClure', 'Gilchrist', 'Ramsey', 'Kerr', 'Lyle', 'McElroy', 'Irvine', 'Cunningham', 'Moffat',
      'McKnight', 'Garrison', 'Pendleton', 'Tolliver', 'Faulkner', 'Ludlow', 'McCaslin', 'Hamill'],
    faces: ['European'], initial: 0.45,
  },
  southern: {
    first: ['Wade', 'Beverley', 'Peyton', 'Randolph', 'Landon', 'Carter', 'Robert', 'Thomas', 'Edmund', 'Langdon', 'Burwell', 'Fitzhugh', 'Henry', 'Lucius', 'Augustus', 'Thornton'],
    last: ['Ravenel', 'Pinckney', 'Rutledge', 'Huger', 'Lenoir', 'Pegram', 'Tazewell', 'Dabney', 'Bocock', 'Ruffin', 'Manigault', 'Legare', 'Gadsden', 'Grimball',
      'Haywood', 'Clopton', 'Spotswood', 'Cabell', 'Brockenbrough', 'Yancey'],
    faces: ['European'], initial: 0.5,
  },
  irish: {
    first: ['Patrick', 'Michael', 'John', 'Thomas', 'James', 'Daniel', 'Dennis', 'Cornelius', 'Timothy', 'Bernard', 'Owen', 'Peter', 'Hugh', 'Edward', 'Terence', 'Martin'],
    last: ['O\'Brien', 'Kelly', 'Murphy', 'Sullivan', 'Callahan', 'Donnelly', 'Keane', 'Brennan', 'Fitzgerald', 'Hogan', 'Dwyer', 'McGrath', 'Flanagan', 'Mulligan',
      'Brophy', 'Nolan', 'Doherty', 'Shea', 'Tierney', 'Moran'],
    faces: ['European'], initial: 0.25,
  },
  german: {
    first: ['Frederick', 'Charles', 'Henry', 'Louis', 'Augustus', 'Gustav', 'Ernst', 'Carl', 'Otto', 'Hermann', 'Adolph', 'William', 'Jacob', 'George', 'Julius', 'Rudolph'],
    last: ['Schmidt', 'Hoffmann', 'Weber', 'Becker', 'Wagner', 'Schaefer', 'Krueger', 'Lehmann', 'Vogel', 'Engel', 'Brandt', 'Fischer', 'Hartmann', 'Kessler',
      'Neumann', 'Schuster', 'Ziegler', 'Baumann', 'Reinhardt', 'Dietrich'],
    faces: ['European'], initial: 0.3,
  },
  jewish: {
    first: ['Joseph', 'Isaac', 'Abraham', 'Solomon', 'Moses', 'Jacob', 'Emanuel', 'Lazarus', 'Samuel', 'Mayer', 'Henry', 'Lewis', 'Marcus', 'Simon', 'Nathan', 'Benjamin'],
    last: ['Rosenthal', 'Bernheimer', 'Wertheim', 'Hirsch', 'Stern', 'Adler', 'Levy', 'Mendes', 'Kohn', 'Lindauer', 'Bamberger', 'Hendricks', 'Strasser', 'Wolff',
      'Nathan', 'Seixas', 'Hellmann', 'Frank', 'Ullmann', 'Gratz'],
    faces: ['European', 'Middle Eastern'], initial: 0.3,
  },
  scandinavian: {
    first: ['Lars', 'Ole', 'Nils', 'Anders', 'Peter', 'Hans', 'Erik', 'Gustav', 'Knut', 'Sven', 'Carl', 'John', 'Halvor', 'Magnus'],
    last: ['Larson', 'Olson', 'Nelson', 'Anderson', 'Peterson', 'Lindquist', 'Swenson', 'Hanson', 'Berg', 'Dahl', 'Lund', 'Norgaard', 'Halvorsen', 'Thorsen'],
    faces: ['European'], initial: 0.2,
  },
  freedman: {
    first: ['Robert', 'James', 'Josiah', 'Hiram', 'Jonathan', 'Francis', 'Richard', 'Benjamin', 'Joseph', 'Isaiah', 'Moses', 'Alonzo', 'Jefferson', 'Abram', 'Prince', 'Aaron'],
    last: ['Freeman', 'Washington', 'Jackson', 'Bryant', 'Coleman', 'Simmons', 'Harris', 'Grant', 'Banks', 'Hayes', 'Booker', 'Mitchell', 'Holloway', 'Bell',
      'Tillman', 'Ellison', 'Lucas', 'Saunders'],
    faces: ['African'], initial: 0.35,
  },
  english: {
    first: ['Joseph', 'Edward', 'Henry', 'Charles', 'Samuel', 'Robert', 'Richard', 'William', 'George', 'Frederick', 'Thomas', 'James', 'John', 'Francis', 'Arthur', 'Edmund',
      'Josiah', 'Septimus', 'Octavius', 'Ralph', 'Hugh', 'Matthew', 'Isaac', 'Nathaniel', 'Benjamin', 'Daniel', 'Peregrine', 'Rowland', 'Walter', 'Alfred', 'Lancelot', 'Jonathan'],
    last: ['Braithwaite', 'Ackroyd', 'Pickersgill', 'Hargreaves', 'Postlethwaite', 'Sowerby', 'Fothergill', 'Ormerod', 'Tennant', 'Whitworth', 'Cropper', 'Rathbone', 'Gurney', 'Backhouse',
      'Mounsey', 'Dodds', 'Liddell', 'Ridley', 'Heathcote', 'Fawcett', 'Armitage', 'Bramley', 'Crossley', 'Holroyd', 'Oddie', 'Raistrick', 'Thwaite', 'Wardle', 'Yeadon',
      'Blenkinsop', 'Atherton', 'Cholmondeley', 'Pemberton', 'Haworth', 'Greenhalgh', 'Entwistle', 'Shuttleworth', 'Ainsley', 'Featherstone', 'Grimshaw', 'Trelawny', 'Penrose'],
    faces: ['European'], initial: 0.15,
  },
  scottish: {
    first: ['Alexander', 'Archibald', 'Duncan', 'Hector', 'James', 'John', 'Robert', 'William', 'Kenneth', 'Malcolm', 'Angus', 'Neil', 'Colin', 'Andrew'],
    last: ['Dalrymple', 'Macgregor', 'Scarth', 'Ferguson', 'Mackenzie', 'Drummond', 'Lindsay', 'Munro', 'Robertson', 'Sinclair', 'Urquhart', 'Mackintosh', 'Fraser', 'Ross',
      'Gilmour', 'Baird'],
    faces: ['European'], initial: 0.15,
  },
  reichGerman: {
    first: ['Friedrich', 'Wilhelm', 'Heinrich', 'Karl', 'Johann', 'August', 'Ludwig', 'Ernst', 'Georg', 'Hermann', 'Gustav', 'Eduard', 'Julius', 'Otto', 'Theodor', 'Rudolf',
      'Ferdinand', 'Franz', 'Joseph', 'Anton', 'Peter', 'Gottfried', 'Christian', 'Adolf', 'Albert', 'Moritz', 'Emil', 'Hugo', 'Konrad', 'Leopold', 'Matthias', 'Robert',
      'Gottlieb', 'Philipp', 'Jakob', 'Bernhard', 'Alexander', 'Viktor', 'Max', 'Leonhard', 'Benedikt'],
    last: ['Achenbach', 'Bachmann', 'Baumgarten', 'Behrends', 'Biedermann', 'Brandis', 'Brockhoff', 'Brüggemann', 'Clausen', 'Crusius', 'Dahlmann', 'Ebeling', 'Eichhorn', 'Falkenberg',
      'Fassbender', 'Gebhardt', 'Gerlach', 'Grothe', 'Hagedorn', 'Heidenreich', 'Heyden', 'Holtzendorff', 'Immermann', 'Jansen', 'Kaltenbach', 'Kestner', 'Kirchhoff', 'Klingemann', 'Koppen',
      'Kramer', 'Kretschmer', 'Lindau', 'Lorenz', 'Lüdecke', 'Merkel', 'Mittweide', 'Neuhaus', 'Oppermann', 'Osterwald', 'Petersen', 'Pfeiffer', 'Quandt', 'Rabe', 'Reichenbach', 'Reinhold',
      'Riedel', 'Rosenkranz', 'Sandkuhl', 'Schlegel', 'Schmitz', 'Schönfeld', 'Schrader', 'Siebel', 'Steinhäuser', 'Strack', 'Tillmanns', 'Uhlig', 'Vogelsang', 'Wegener', 'Weidenmüller',
      'Wolters', 'Zimmermann'],
    faces: ['European'], initial: 0,
  },
  nobleGerman: {
    first: ['Friedrich', 'Wilhelm', 'Karl', 'August', 'Albrecht', 'Joachim', 'Bogislav', 'Leopold', 'Ernst', 'Heinrich', 'Kuno', 'Botho', 'Achim', 'Ewald', 'Hans', 'Otto'],
    last: ['von Arnstedt', 'von der Recke', 'von Lettow', 'von Quast', 'von Seydlitz', 'von Winterfeld', 'von Wallenrodt', 'von Zitzewitz', 'von Rohr', 'von Kleist', 'von der Marwitz', 'von Puttkamer'],
    faces: ['European'], initial: 0,
  },
  jewishGerman: {
    first: ['Moritz', 'Joseph', 'Samuel', 'Salomon', 'Ludwig', 'Jakob', 'Meyer', 'Julius', 'Heinrich', 'Simon', 'Abraham', 'Isidor', 'Bernhard', 'Wolf'],
    last: ['Friedländer', 'Lazarus', 'Oppenfeld', 'Ephraim', 'Liebermann', 'Magnus', 'Heymann', 'Goldschmidt', 'Marcuse', 'Reichenheim', 'Ladenburg'],
    faces: ['European', 'Middle Eastern'], initial: 0,
  },
  japanese: {
    first: ['Tokutaro', 'Kinnosuke', 'Seizo', 'Gonpachi', 'Naokichi', 'Shunsuke', 'Kenzo', 'Matasaburo', 'Bunkichi', 'Ryohei', 'Junzo', 'Tatsunosuke', 'Shigenori', 'Masakata', 'Eitaro', 'Kyutaro',
      'Hanjiro', 'Takeshi', 'Giichi', 'Yonosuke', 'Kosaku', 'Tomejiro', 'Senkichi', 'Hidetaro', 'Kanjiro', 'Rokuro', 'Sadayoshi', 'Umejiro', 'Tsunekichi', 'Isaburo'],
    last: ['Hasegawa', 'Nitta', 'Sakuma', 'Uchida', 'Matsuki', 'Okubora', 'Takeda', 'Kitamura', 'Honma', 'Ishiguro', 'Segawa', 'Nakajima', 'Miyake', 'Kuroda', 'Fukuzawa', 'Mizuno', 'Ogino', 'Terao',
      'Yamane', 'Sugiura', 'Kondo', 'Arai', 'Toda', 'Hirose', 'Katagiri', 'Nomura', 'Kubota', 'Asano', 'Inagaki', 'Tsukamoto', 'Makino', 'Yoshikawa', 'Ohara', 'Sasaki', 'Ebina', 'Wada'],
    faces: ['East Asian'], initial: 0, familyFirst: true,
  },
  hispanic: {
    first: ['José', 'Juan', 'Manuel', 'Francisco', 'Carlos', 'Luis', 'Antonio', 'Eduardo', 'Ramón', 'Julio', 'Emilio', 'Federico', 'Tomás', 'Ricardo', 'Agustín', 'Bernardo', 'Rafael', 'Joaquín', 'Ezequiel', 'Nicolás'],
    last: ['Anchorena', 'Unzué', 'Pereyra', 'Alvear', 'Ocampo', 'Martínez de Hoz', 'Guerrico', 'Iraola', 'Lezama', 'Santamarina', 'Errázuriz', 'Larraín', 'Ossa', 'Cousiño', 'Montt', 'Aramayo', 'Pardo', 'Candamo', 'Echenique', 'Urquiza', 'Lacroze', 'Bemberg', 'Elortondo', 'Saavedra'],
    faces: ['European'], initial: 0,
  },
  brazilian: {
    first: ['João', 'Antônio', 'Francisco', 'José', 'Manuel', 'Joaquim', 'Luís', 'Carlos', 'Bernardino', 'Rodrigo', 'Paulo', 'Afonso', 'Domingos', 'Inácio', 'Cândido', 'Honório'],
    last: ['Prado', 'Queirós', 'Teixeira', 'Souza Aranha', 'Paes Leme', 'Junqueira', 'Matarazzo', 'Monteiro', 'Siqueira', 'Bulhões', 'Carvalho', 'Guinle', 'Lage', 'Ottoni', 'Penteado', 'Vergueiro'],
    faces: ['European'], initial: 0,
  },
  french: {
    first: ['Jules', 'Émile', 'Henri', 'Louis', 'Auguste', 'Édouard', 'Gustave', 'Alphonse', 'Charles', 'Eugène', 'Léon', 'Paul', 'Adolphe', 'Frédéric', 'Maurice', 'Armand', 'Achille', 'Prosper'],
    last: ['Hottinguer', 'Mallet', 'Schneider', 'Wendel', 'Germain', 'Donon', 'Mirès', 'Fould', 'Vernes', 'Mirabaud', 'Seillière', 'Darblay', 'Bartholony', 'Delahante', 'Lebaudy', 'Pinard', 'Dollfus', 'Koechlin', 'Say', 'Mangini'],
    faces: ['European'], initial: 0,
  },
  italian: {
    first: ['Giuseppe', 'Giovanni', 'Carlo', 'Luigi', 'Francesco', 'Pietro', 'Antonio', 'Vittorio', 'Enrico', 'Domenico', 'Alessandro', 'Ferdinando', 'Raffaele', 'Ubaldino'],
    last: ['Balduino', 'Bombrini', 'Breda', 'Rubattino', 'Florio', 'Pirelli', 'Rossi', 'Erba', 'Orlando', 'Peruzzi', 'Bastogi', 'Medici', 'Brambilla', 'Crespi', 'Borsalino', 'Carminati'],
    faces: ['European'], initial: 0,
  },
  russian: {
    first: ['Ivan', 'Pyotr', 'Nikolai', 'Alexei', 'Sergei', 'Vasily', 'Dmitri', 'Fyodor', 'Mikhail', 'Pavel', 'Konstantin', 'Grigory', 'Timofei', 'Kuzma', 'Savva', 'Arkady', 'Ilya', 'Yakov'],
    last: ['Morozov', 'Ryabushinsky', 'Khludov', 'Kokorev', 'Chizhov', 'Gubonin', 'Naidenov', 'Tretyakov', 'Soldatenkov', 'Shchukin', 'Bakhrushin', 'Alexeyev', 'Prokhorov', 'Konshin', 'Vtorov', 'Golitsyn', 'Obolensky', 'Bobrinsky', 'Abaza', 'Lamansky'],
    faces: ['European'], initial: 0,
  },
  polish: {
    first: ['Jan', 'Stanisław', 'Józef', 'Władysław', 'Kazimierz', 'Tadeusz', 'Leopold', 'Feliks', 'Henryk', 'Ignacy', 'Karol', 'Wacław'],
    last: ['Natanson', 'Epstein', 'Wawelberg', 'Lubomirski', 'Zamoyski', 'Potocki', 'Branicki', 'Rotwand', 'Toeplitz', 'Lilpop', 'Norblin', 'Szlenkier'],
    faces: ['European'], initial: 0,
  },
  russianJewish: {
    first: ['Samuel', 'Lazar', 'Yakov', 'Abram', 'Horace', 'Isaak', 'Moisei', 'Avraam', 'Leon', 'Grigory', 'Naum', 'Boris'],
    last: ['Ginzburg', 'Brodsky', 'Zak', 'Varshavsky', 'Efrussi', 'Rafalovich', 'Halpern', 'Kaufman', 'Levin', 'Ashkenazi', 'Gurevich', 'Rubinstein'],
    faces: ['European', 'Middle Eastern'], initial: 0,
  },
  indian: {
    first: ['Ramchandra', 'Govind', 'Mangaldas', 'Narottam', 'Gokuldas', 'Hari', 'Dwarkanath', 'Rajendra', 'Prasanna', 'Bhau', 'Vithal', 'Krishnaji', 'Nathubhai', 'Lalubhai', 'Ambalal', 'Gopal', 'Sitaram', 'Jagannath'],
    last: ['Mookerjee', 'Banerjee', 'Ghose', 'Tagore', 'Mullick', 'Sheth', 'Desai', 'Parekh', 'Joshi', 'Ranade', 'Gokhale', 'Kirloskar', 'Birla', 'Goenka', 'Poddar', 'Thackersey', 'Morarji', 'Mehta', 'Iyer', 'Chetty', 'Naidu', 'Pillai'],
    faces: ['South Asian'], initial: 0,
  },
  parsi: {
    first: ['Jamsetji', 'Dinshaw', 'Nusserwanji', 'Cowasji', 'Framji', 'Pestonji', 'Sorabji', 'Jehangir', 'Bomanji', 'Dadabhai', 'Rustomji', 'Ardeshir'],
    last: ['Wadia', 'Readymoney', 'Jeejeebhoy', 'Petit', 'Cama', 'Banaji', 'Dadyseth', 'Godrej', 'Patel', 'Mody', 'Vakil', 'Davar'],
    faces: ['South Asian', 'Middle Eastern'], initial: 0,
  },
  indianMuslim: {
    first: ['Mahomed', 'Abdul', 'Karim', 'Rahimtulla', 'Fazulbhoy', 'Ibrahim', 'Currimbhoy', 'Adamji', 'Hassan', 'Yusuf', 'Ismail', 'Habib'],
    last: ['Currimbhoy', 'Peerbhoy', 'Jaffer', 'Sayani', 'Habib', 'Chinoy', 'Tyabji', 'Dawood', 'Khan', 'Ali', 'Bhimji', 'Lalji'],
    faces: ['South Asian'], initial: 0,
  },
  chinese: {
    first: ['Hsiao-tung', 'Tsu-yi', 'Ting-fang', 'Yuan-pei', 'Kuo-chang', 'Ho-ling', 'Shih-chang', 'Chi-tsung', 'Hung-tsao', 'Ju-lin', 'Chao-yuan', 'Pei-fu', 'Wen-chao', 'Te-sheng', 'Kuang-chi', 'Yung-ching', 'Hsueh-liang', 'Chun-hsuan', 'Yu-lin', 'Tsung-han'],
    last: ['Chu', 'Wu', 'Tang', 'Chou', 'Yen', 'Hsu', 'Chen', 'Lin', 'Kuo', 'Sun', 'Ho', 'Yeh', 'Shen', 'Fang', 'Tsao', 'Kung', 'Pan', 'Yang', 'Tsai', 'Lo', 'Hu', 'Wang', 'Li', 'Huang'],
    faces: ['East Asian'], initial: 0, familyFirst: true,
  },
};

type Region = 'britain' | 'germany' | 'japan' | 'northeast' | 'midwest' | 'south' | 'west' | 'southAmerica' | 'europe' | 'russia' | 'india' | 'china';

const SCENARIOS: Record<string, { region: Region; start: number }> = {
  'railway-mania-1844': { region: 'britain', start: 1844 },
  'railway-interest-1848': { region: 'britain', start: 1848 },
  'ny-central-1853': { region: 'northeast', start: 1853 },
  'trunk-lines-1865': { region: 'northeast', start: 1865 },
  'indiana-1840': { region: 'midwest', start: 1840 },
  'gateway-1847': { region: 'midwest', start: 1847 },
  'south-1865': { region: 'south', start: 1865 },
  'germany-1844': { region: 'germany', start: 1844 },
  'japan-1881': { region: 'japan', start: 1881 },
  'pacific-race-1864': { region: 'west', start: 1864 },
  'world-south-america': { region: 'southAmerica', start: 1890 },
  'world-europe': { region: 'europe', start: 1870 },
  'world-russia': { region: 'russia', start: 1870 },
  'world-india': { region: 'india', start: 1880 },
  'world-china': { region: 'china', start: 1905 },
};

/** The year a scenario opens, for people whose look is fixed for the whole game (the agents for hire). */
export const scenarioStart = (scenarioId: string) => SCENARIOS[scenarioId]?.start ?? 1860;

/** 0 before `from`, rising to 1 at `full`. */
const ramp = (year: number, from: number, full: number) => Math.max(0, Math.min(1, (year - from) / (full - from)));

/**
 * How likely a man of each origin is to be found in a scenario's offices
 * in a given year. Weights, not shares: only the ratios matter.
 */
export function originWeights(scenarioId: string, year: number): [Origin, number][] {
  const region = SCENARIOS[scenarioId]?.region ?? 'northeast';
  // The famine Irish and the 1848 Germans reach the offices a generation after the docks.
  const irish = ramp(year, 1845, 1885), german = ramp(year, 1845, 1880), nordic = ramp(year, 1865, 1890), jews = ramp(year, 1850, 1880);
  const reconstruction = year >= 1867 && year <= 1877 ? 1 : 0.1;
  const w: Partial<Record<Origin, number>> =
    region === 'britain' ? { english: 78, scottish: 16, irish: 4, jewish: 2 }
    : region === 'germany' ? { reichGerman: 86, nobleGerman: 8, jewishGerman: 6 }
    : region === 'japan' ? { japanese: 1 }
    : region === 'southAmerica' ? { hispanic: 52, brazilian: 28, english: 9, scottish: 3, italian: 4 + 4 * ramp(year, 1880, 1910), german: 3 }
    : region === 'europe' ? { french: 30, reichGerman: 18, english: 16, italian: 14, hispanic: 6, jewishGerman: 5, scottish: 3, polish: 2 }
    : region === 'russia' ? { russian: 62, polish: 14, reichGerman: 10, russianJewish: 10 }
    : region === 'india' ? { indian: 52, indianMuslim: 14, parsi: 10, english: 18, scottish: 6 }
    : region === 'china' ? { chinese: 86, english: 7, scottish: 4, japanese: 3 }
    : region === 'south' ? { southern: 55, scotsIrish: 22, yankee: 4 + 10 * reconstruction, german: 3 + 4 * german, irish: 1 + 4 * irish, jewish: 1 + 3 * jews, freedman: 0.5 + 4 * reconstruction }
    : region === 'midwest' ? { yankee: 40, scotsIrish: 20, pennDutch: 12, southern: 7, knickerbocker: 3, german: 2 + 12 * german, irish: 1 + 8 * irish, scandinavian: 6 * nordic, jewish: 2 * jews, freedman: 0.3 }
    : region === 'west' ? { yankee: 40, scotsIrish: 12, knickerbocker: 4, southern: 6, pennDutch: 4, irish: 4 + 10 * irish, german: 3 + 8 * german, jewish: 1 + 4 * jews, scandinavian: 3 * nordic, freedman: 0.3 }
    : { yankee: 40, knickerbocker: 16, pennDutch: 8, scotsIrish: 12, southern: 2, irish: 1 + 9 * irish, german: 1 + 9 * german, jewish: 1 + 5 * jews, scandinavian: 1 * nordic, freedman: 0.4 };
  return (Object.entries(w) as [Origin, number][]).filter(([, n]) => n > 0);
}

/** A small deterministic hash of a string, 0 to 1. */
export function unitHash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return (x >>> 0) / 4294967296;
}

/** One origin drawn from the weights with a 0..1 roll. */
export function drawOrigin(scenarioId: string, year: number, roll: number): Origin {
  const list = originWeights(scenarioId, year);
  const total = list.reduce((s, [, n]) => s + n, 0);
  let left = roll * total;
  for (const [b, n] of list) if ((left -= n) < 0) return b;
  return list[list.length - 1]![0];
}

/** The origin a generated name came from, by its surname. Unknown names count as Yankee (or English in Britain, or German in Germany). */
export function originOfName(name: string, scenarioId = ''): Origin {
  if (SCENARIOS[scenarioId]?.region === 'japan') return 'japanese';
  const last = name.replace(/^(Col|Major|Capt|Gen|Judge|Dr|Rev)\.? /, '').split(' ').filter((w) => !/^[A-Z]\.$/.test(w)).slice(1).join(' ');
  for (const [b, spec] of Object.entries(ORIGINS) as [Origin, OriginSpec][]) if (spec.last.includes(last)) return b;
  const region = SCENARIOS[scenarioId]?.region;
  return region === 'britain' ? 'english' : region === 'germany' ? 'reichGerman' : region === 'china' ? 'chinese' : region === 'india' ? 'indian' : region === 'russia' ? 'russian' : region === 'southAmerica' ? 'hispanic' : region === 'europe' ? 'french' : 'yankee';
}
