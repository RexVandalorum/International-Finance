import type { Pt } from './fit';
import { HISTORICAL_PHOTOS } from '../paint/photos';

// The donors: public-domain photographs, each marked at the same points of
// the face (see POINTS in fit.ts), in the 300 by 360 crop the game keeps.
// To add one, crop it the same way into src/assets/portraits, add it to
// HISTORICAL_PHOTOS, and mark its points here.

export interface DonorInfo {
  id: string;
  name: string;
  /** What he brings: the beard, the hair, the coat. */
  note: string;
  src: string;
  points: Pt[];
}

export const DONORS: DonorInfo[] = [
  { id: 'gould', name: 'Jay Gould', note: 'Full dark beard, receding hair', src: HISTORICAL_PHOTOS.gould!, points: [[125, 15], [80, 55], [185, 55], [77, 95], [177, 92], [95, 86], [145, 85], [97, 95], [142, 94], [120, 122], [107, 124], [131, 122], [107, 141], [137, 140], [82, 137], [165, 135], [117, 165], [95, 180], [185, 165], [125, 225], [20, 235], [280, 225], [120, 213]] },
  { id: 'vanderbilt', name: 'Cornelius Vanderbilt', note: 'Clean chin, side whiskers, unruly grey hair', src: HISTORICAL_PHOTOS.vanderbilt!, points: [[155, 35], [107, 65], [212, 65], [107, 105], [207, 107], [120, 100], [165, 102], [120, 107], [165, 112], [142, 135], [132, 135], [152, 137], [127, 156], [162, 159], [117, 150], [197, 155], [145, 182], [115, 185], [200, 175], [130, 240], [20, 260], [280, 250], [145, 188]] },
  { id: 'morgan', name: 'J. P. Morgan', note: 'Heavy moustache, bald crown', src: HISTORICAL_PHOTOS.morgan!, points: [[145, 22], [87, 65], [215, 65], [80, 115], [217, 110], [102, 102], [167, 102], [105, 115], [165, 115], [135, 150], [120, 152], [150, 152], [112, 182], [160, 180], [87, 165], [202, 160], [137, 210], [95, 205], [200, 205], [115, 245], [20, 220], [285, 220], [137, 214]] },
  { id: 'carnegie', name: 'Andrew Carnegie', note: 'White trimmed beard, white hair', src: HISTORICAL_PHOTOS.carnegie!, points: [[145, 17], [95, 50], [202, 50], [102, 90], [200, 87], [130, 82], [180, 82], [132, 90], [177, 90], [155, 117], [145, 120], [167, 120], [140, 137], [172, 137], [105, 130], [197, 127], [155, 160], [125, 180], [190, 170], [180, 205], [20, 210], [250, 210], [155, 175]] },
];
