import { drawOrigin, ORIGINS, scenarioStart, type Origin } from './peopleOrigins';

// Names for the men who take posts with your roads and companies. The name
// pools by origin live in peopleOrigins.ts; these older flat lists are kept
// for the sandbox's made-up barons.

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
const LETTERS = 'ABCDEFGHJKLMNPRSTW';

/** A small deterministic hash of a string, 0 to 1. */
function h(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return (x >>> 0) / 4294967296;
}

/** Who a generated man is: his name, the origin it came from, and what picks his face. */
export interface Identity {
  name: string;
  origin: Origin;
  /** The list's key; with the slot it picks his face so a list's men differ. */
  faceKey: string;
  slot: number;
}

/**
 * The i-th of a list of candidates drawn from one key. Each man's origin is
 * drawn from the scenario's region and the year, and his name and later his
 * face both come from it. The three of a list never share a surname; some go
 * by a middle initial, as men did on letterheads and in the papers.
 */
export function officerIdentity(scenarioId: string, key: string, i: number, year = scenarioStart(scenarioId)): Identity {
  const origin = drawOrigin(scenarioId, year, h(`${key}|${i}|origin`));
  const { first, last, initial, familyFirst } = ORIGINS[origin];
  const f = first[(Math.floor(h(`${key}|${i}|f`) * first.length) + i * 11) % first.length]!;
  const l = last[(Math.floor(h(`${key}|${origin}|l`) * last.length) + i) % last.length]!;
  const m = h(`${key}|${i}|m`);
  const name = familyFirst ? `${l} ${f}` : m < initial ? `${f} ${LETTERS[Math.floor((m * 97) % 1 * LETTERS.length)]}. ${l}` : `${f} ${l}`;
  return { name, origin, faceKey: key, slot: i };
}

/** Just the name of the i-th man of a list. */
export function officerName(scenarioId: string, key: string, i: number, year?: number): string {
  return officerIdentity(scenarioId, key, i, year).name;
}

export const NAME_POOLS = { AMERICAN_FIRST, AMERICAN_LAST, BRITISH_FIRST, BRITISH_LAST };
