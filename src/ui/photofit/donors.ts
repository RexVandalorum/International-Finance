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
  { id: 'gould', name: 'Jay Gould', note: 'Full dark beard, receding hair', src: HISTORICAL_PHOTOS['gould']!, points: [[125, 15], [80, 55], [185, 55], [77, 95], [177, 92], [95, 86], [145, 85], [97, 95], [142, 94], [120, 122], [107, 124], [131, 122], [107, 141], [137, 140], [82, 137], [165, 135], [117, 165], [95, 180], [185, 165], [125, 225], [20, 235], [280, 225], [120, 213]] },
  { id: 'vanderbilt', name: 'Cornelius Vanderbilt', note: 'Clean chin, side whiskers, unruly grey hair', src: HISTORICAL_PHOTOS['vanderbilt']!, points: [[155, 35], [107, 65], [212, 65], [107, 105], [207, 107], [120, 100], [165, 102], [120, 107], [165, 112], [142, 135], [132, 135], [152, 137], [127, 156], [162, 159], [117, 150], [197, 155], [145, 182], [115, 185], [200, 175], [130, 240], [20, 260], [280, 250], [145, 188]] },
  { id: 'morgan', name: 'J. P. Morgan', note: 'Heavy moustache, bald crown', src: HISTORICAL_PHOTOS['morgan']!, points: [[145, 22], [87, 65], [215, 65], [80, 115], [217, 110], [102, 102], [167, 102], [105, 115], [165, 115], [135, 150], [120, 152], [150, 152], [112, 182], [160, 180], [87, 165], [202, 160], [137, 210], [95, 205], [200, 205], [115, 245], [20, 220], [285, 220], [137, 214]] },
  { id: 'carnegie', name: 'Andrew Carnegie', note: 'White trimmed beard, white hair', src: HISTORICAL_PHOTOS['carnegie']!, points: [[145, 17], [95, 50], [202, 50], [102, 90], [200, 87], [130, 82], [180, 82], [132, 90], [177, 90], [155, 117], [145, 120], [167, 120], [140, 137], [172, 137], [105, 130], [197, 127], [155, 160], [125, 180], [190, 170], [180, 205], [20, 210], [250, 210], [155, 175]] },
  { id: 'harriman', name: 'Edward H. Harriman', note: 'Heavy moustache, pince-nez, receding hair', src: HISTORICAL_PHOTOS['harriman']!, points: [[151, 14], [92, 60], [204, 56], [97, 105], [206, 104], [123, 92], [181, 92], [125, 100], [179, 100], [151, 132], [142, 135], [162, 135], [134, 155], [172, 155], [104, 151], [200, 148], [151, 183], [107, 186], [192, 183], [151, 211], [36, 232], [270, 225], [151, 184]] },
  { id: 'george-gould', name: 'George J. Gould', note: 'Clipped moustache, short hair', src: HISTORICAL_PHOTOS['george-gould']!, points: [[141, 17], [75, 56], [210, 56], [72, 119], [213, 119], [99, 107], [165, 103], [100, 128], [165, 122], [132, 155], [120, 159], [150, 157], [115, 185], [170, 179], [84, 187], [204, 179], [143, 226], [104, 234], [209, 226], [143, 265], [15, 258], [285, 246], [143, 228]] },
  { id: 'westinghouse', name: 'George Westinghouse', note: 'Thick moustache and side whiskers, dark hair', src: HISTORICAL_PHOTOS['westinghouse']!, points: [[156, 22], [83, 63], [225, 72], [87, 128], [210, 128], [98, 116], [147, 119], [98, 127], [145, 128], [124, 164], [111, 164], [134, 164], [106, 187], [150, 187], [87, 201], [195, 201], [126, 224], [104, 239], [210, 214], [134, 257], [9, 274], [291, 258], [126, 224]] },
  { id: 'flagler', name: 'Henry Flagler', note: 'White moustache, white hair', src: HISTORICAL_PHOTOS['flagler']!, points: [[150, 22], [92, 65], [213, 65], [92, 109], [216, 111], [107, 94], [153, 94], [108, 105], [153, 101], [126, 138], [117, 140], [140, 140], [111, 166], [155, 163], [98, 170], [203, 170], [135, 203], [117, 218], [210, 201], [140, 244], [15, 263], [291, 247], [135, 203]] },
  { id: 'villard', name: 'Henry Villard', note: 'Grey moustache, high forehead', src: HISTORICAL_PHOTOS['villard']!, points: [[161, 22], [97, 59], [224, 63], [95, 108], [224, 108], [120, 94], [172, 96], [124, 105], [172, 105], [149, 138], [138, 140], [163, 140], [129, 158], [175, 158], [106, 167], [213, 167], [152, 195], [116, 204], [211, 190], [147, 229], [15, 243], [285, 234], [152, 195]] },
  { id: 'cooke', name: 'Jay Cooke', note: 'Long full beard, swept-back hair', src: HISTORICAL_PHOTOS['cooke']!, points: [[135, 22], [83, 68], [203, 72], [99, 108], [201, 108], [141, 98], [185, 98], [145, 105], [183, 103], [169, 136], [159, 138], [177, 138], [151, 154], [187, 152], [119, 148], [199, 144], [167, 172], [119, 188], [211, 180], [167, 223], [0, 249], [291, 234], [167, 256]] },
  { id: 'kahn', name: 'Otto Kahn', note: 'Waxed moustache, neat dark hair', src: HISTORICAL_PHOTOS['kahn']!, points: [[137, 22], [71, 67], [205, 67], [78, 114], [210, 112], [99, 104], [156, 101], [101, 116], [156, 113], [125, 152], [116, 154], [137, 154], [109, 176], [148, 173], [87, 178], [194, 173], [130, 206], [113, 211], [194, 197], [134, 244], [9, 225], [291, 199], [130, 206]] },
  { id: 'stilwell', name: 'Arthur Stilwell', note: 'Curled moustache, receding hair', src: HISTORICAL_PHOTOS['stilwell']!, points: [[147, 22], [78, 78], [210, 78], [81, 127], [216, 127], [130, 109], [189, 107], [136, 118], [189, 116], [162, 157], [149, 161], [176, 161], [140, 184], [184, 182], [105, 196], [206, 196], [159, 223], [122, 230], [206, 215], [132, 250], [9, 260], [291, 260], [159, 223]] },
  { id: 'lovett', name: 'Robert S. Lovett', note: 'Clean-shaven, lean face', src: HISTORICAL_PHOTOS['lovett']!, points: [[153, 22], [84, 66], [228, 66], [89, 125], [235, 123], [106, 114], [168, 114], [111, 124], [169, 123], [141, 165], [129, 167], [153, 167], [119, 194], [166, 193], [99, 200], [218, 194], [141, 229], [114, 239], [213, 224], [139, 269], [9, 272], [291, 254], [141, 229]] },
  { id: 'scott', name: 'Thomas A. Scott', note: 'Clean chin, swept grey hair', src: HISTORICAL_PHOTOS['scott']!, points: [[151, 22], [96, 58], [218, 62], [122, 109], [220, 107], [153, 102], [198, 101], [158, 110], [196, 109], [184, 138], [176, 142], [193, 142], [169, 158], [198, 158], [147, 164], [213, 164], [187, 182], [147, 191], [213, 187], [147, 218], [36, 227], [267, 227], [187, 182]] },
];
