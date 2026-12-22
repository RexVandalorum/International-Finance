import { isMania, inNation, isGermany } from './era';

// Names for the men who take posts with your roads and companies. American
// names are the Yankee, Knickerbocker, Pennsylvania-Dutch, Scots-Irish and
// Southern names of the railroad offices of the 1840s to the 1880s; British
// ones those of the railway boardrooms and engine sheds of the 1840s.

const AMERICAN_FIRST = [
  'Horace', 'Silas', 'Ezra', 'Josiah', 'Amos', 'Elihu', 'Thaddeus', 'Cyrus', 'Hiram', 'Gideon', 'Ambrose', 'Lucius', 'Erastus', 'Zenas', 'Orrin', 'Rufus',
  'Abijah', 'Alonzo', 'Asa', 'Barnabas', 'Calvin', 'Chauncey', 'Cornelius', 'Darius', 'Ebenezer', 'Eli', 'Elisha', 'Enoch', 'Ephraim', 'Ezekiel', 'Hezekiah', 'Ichabod',
  'Isaiah', 'Jabez', 'Jared', 'Jedediah', 'Jonas', 'Leander', 'Lemuel', 'Levi', 'Lorenzo', 'Marcus', 'Moses', 'Nathaniel', 'Obadiah', 'Oliver', 'Philander', 'Phineas',
  'Reuben', 'Roswell', 'Seth', 'Solomon', 'Sylvester', 'Theodore', 'Thomas', 'Truman', 'Uriah', 'Warren', 'Zebulon', 'Augustus', 'Benjamin', 'Franklin', 'Jacob', 'Matthias',
];
const AMERICAN_LAST = [
  'Whitcomb', 'Pettibone', 'Haskell', 'Brainerd', 'Starkweather', 'Coffin', 'Gilchrist', 'Thayer', 'Loomis', 'Bassett', 'Prentiss', 'Ruggles', 'Dunham', 'Sprague', 'Wadsworth', 'Kimball',
  'Ainsworth', 'Babcock', 'Bigelow', 'Blanchard', 'Bowditch', 'Brewster', 'Buckingham', 'Bulkeley', 'Chittenden', 'Converse', 'Crane', 'Cutler', 'Delano', 'Dwight', 'Eastman',
  'Fairbanks', 'Fenwick', 'Fessenden', 'Gaylord', 'Goodhue', 'Griswold', 'Hammond', 'Hazard', 'Hitchcock', 'Hollister', 'Hotchkiss', 'Huntoon', 'Ingersoll', 'Kellogg', 'Ketcham', 'Lathrop',
  'Livermore', 'Mallory', 'Merriam', 'Munson', 'Northrup', 'Olmsted', 'Palmer', 'Peabody', 'Phelps', 'Pomeroy', 'Rathbone', 'Sedgwick', 'Shattuck', 'Stoddard', 'Talcott', 'Tolliver',
  'Van Alstyne', 'Van Rensselaer', 'Schermerhorn', 'Brinckerhoff', 'Ten Eyck', 'Hostetter', 'Shoemaker', 'Garrison', 'McCandless', 'McKeever', 'Pendleton', 'Ludlow', 'Wolcott', 'Woodbury', 'Faulkner', 'Ravenel', 'Pinckney',
];
const BRITISH_FIRST = [
  'Joseph', 'Edward', 'Henry', 'Charles', 'Samuel', 'Robert', 'Richard', 'William', 'George', 'Frederick', 'Thomas', 'James', 'John', 'Francis', 'Arthur', 'Edmund',
  'Josiah', 'Septimus', 'Octavius', 'Ralph', 'Hugh', 'Matthew', 'Isaac', 'Nathaniel', 'Benjamin', 'Daniel', 'Peregrine', 'Rowland', 'Walter', 'Alfred', 'Lancelot', 'Jonathan',
];
const BRITISH_LAST = [
  'Braithwaite', 'Ackroyd', 'Pickersgill', 'Hargreaves', 'Postlethwaite', 'Sowerby', 'Fothergill', 'Ormerod', 'Tennant', 'Whitworth', 'Cropper', 'Rathbone', 'Gurney', 'Backhouse',
  'Mounsey', 'Dodds', 'Liddell', 'Ridley', 'Heathcote', 'Fawcett',
  'Armitage', 'Bramley', 'Crossley', 'Holroyd', 'Oddie', 'Raistrick', 'Scarth', 'Thwaite', 'Wardle', 'Yeadon', 'Dalrymple', 'Macgregor', 'Blenkinsop', 'Atherton', 'Cholmondeley', 'Pemberton', 'Haworth', 'Greenhalgh', 'Entwistle', 'Shuttleworth', 'Ainsley', 'Featherstone', 'Grimshaw', 'Trelawny', 'Penrose',
];
const GERMAN_FIRST = [
  'Friedrich', 'Wilhelm', 'Heinrich', 'Karl', 'Johann', 'August', 'Ludwig', 'Ernst', 'Georg', 'Hermann', 'Gustav', 'Eduard', 'Julius', 'Otto', 'Theodor', 'Rudolf',
  'Ferdinand', 'Franz', 'Joseph', 'Anton', 'Peter', 'Gottfried', 'Christian', 'Adolf', 'Albert', 'Moritz', 'Emil', 'Hugo', 'Konrad', 'Leopold', 'Matthias', 'Robert',
  'Gottlieb', 'Philipp', 'Jakob', 'Samuel', 'Bernhard', 'Alexander', 'Viktor', 'Max', 'Leonhard', 'Benedikt',
];
const GERMAN_LAST = [
  'Achenbach', 'Bachmann', 'Baumgarten', 'Behrends', 'Biedermann', 'Brandis', 'Brockhoff', 'Brüggemann', 'Clausen', 'Crusius', 'Dahlmann', 'Ebeling', 'Eichhorn', 'Falkenberg', 'Fassbender', 'Gebhardt',
  'Gerlach', 'Grothe', 'Hagedorn', 'Hartmann', 'Heidenreich', 'Heyden', 'Holtzendorff', 'Immermann', 'Jansen', 'Kaltenbach', 'Kestner', 'Kirchhoff', 'Klingemann', 'Koppen', 'Kramer', 'Kretschmer',
  'Lindau', 'Lorenz', 'Lüdecke', 'Merkel', 'Mittweide', 'Neuhaus', 'Oppermann', 'Osterwald', 'Petersen', 'Pfeiffer', 'Quandt', 'Rabe', 'Reichenbach', 'Reinhold', 'Riedel', 'Rosenkranz',
  'Sandkuhl', 'Schlegel', 'Schmitz', 'Schönfeld', 'Schrader', 'Seydlitz', 'Siebel', 'Steinhäuser', 'Strack', 'Tillmanns', 'Uhlig', 'Vogelsang', 'Wallenstein', 'Wegener', 'Weidenmüller', 'Winterfeld',
  'Wolters', 'Ziegler', 'Zimmermann', 'von Arnstedt', 'von der Recke', 'von Lettow', 'von Quast', 'Hirsch', 'Friedländer', 'Lazarus',
];
const LETTERS = 'ABCDEFGHJKLMNPRSTW';

/** A small deterministic hash of a string, 0 to 1. */
function h(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return (x >>> 0) / 4294967296;
}

/**
 * A name for the i-th of a list of candidates drawn from one key. The three of
 * a list never share a surname; some go by a middle initial, as men did on
 * letterheads and in the papers.
 */
export function officerName(scenarioId: string, key: string, i: number): string {
  const british = isMania(scenarioId);
  const first = inNation(scenarioId, AMERICAN_FIRST, BRITISH_FIRST, GERMAN_FIRST);
  const last = inNation(scenarioId, AMERICAN_LAST, BRITISH_LAST, GERMAN_LAST);
  const f = first[(Math.floor(h(`${key}|${i}|f`) * first.length) + i * 11) % first.length]!;
  const l = last[(Math.floor(h(`${key}|l`) * last.length) + i * 17) % last.length]!;
  const m = h(`${key}|${i}|m`);
  return m < (british ? 0.15 : isGermany(scenarioId) ? 0 : 0.45) ? `${f} ${LETTERS[Math.floor((m * 97) % 1 * LETTERS.length)]}. ${l}` : `${f} ${l}`;
}

export const NAME_POOLS = { AMERICAN_FIRST, AMERICAN_LAST, BRITISH_FIRST, BRITISH_LAST, GERMAN_FIRST, GERMAN_LAST };
