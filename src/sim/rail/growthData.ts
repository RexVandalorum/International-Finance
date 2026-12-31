import { japan } from './worldMaps/japan';
import { NEIGHBOUR_CENSUS } from './scenarios/indianaNeighbours';
import { NYC_MORE_CENSUS } from './scenarios/nyCentralTowns';
import { GATEWAY_CENSUS, GATEWAY_FOLDED } from './scenarios/gatewayTowns';
import { SOUTH_CENSUS } from './scenarios/southTowns';
import { GERMAN_CENSUS, GERMAN_CENSUS_YEARS } from './scenarios/germanTowns';
import { MANIA_CENSUS } from './scenarios/britishCensus';
import { BRITISH_CENSUS, BRITISH_CENSUS_YEARS } from './scenarios/britishTowns';
import { EDGE_CENSUS } from './scenarios/edgeTowns';
import { WORLD_MAPS } from './worldMaps';
import { WORLD_CENSUS_YEARS } from './worldMaps/build';

// The census figures that city growth follows in a historic game, and the
// tides of people that drive it: immigrants landing at the seaports, and
// settlers moving west (in Britain, country people moving to the towns).
//
// Figures are rounded, in thousands, from the United States and Canadian
// censuses of 1860, 1870, 1880 and 1890 (for Indiana and its neighbours, of
// 1840, 1850, 1860 and 1870), and the British censuses of 1841, 1851, 1861
// and 1871. Where a city later annexed its neighbours the figures
// follow the place the map means (New York with Brooklyn and Jersey City,
// Pittsburgh with Allegheny, Manchester with Salford). Only the ratios between
// censuses are used: the map's own population is the starting point.

/** Census years that open each decade of the table, by scenario. */
export const CENSUS_YEARS: Record<string, number[]> = {
  'trunk-lines-1865': [1860, 1870, 1880, 1890],
  'railway-mania-1844': [1841, 1851, 1861, 1871],
  'indiana-1840': [1840, 1850, 1860, 1870],
  'gateway-1847': [1840, 1850, 1860, 1870],
  'ny-central-1853': [1850, 1860, 1870, 1880],
  'pacific-race-1864': [1860, 1870, 1880, 1890],
  'south-1865': [1860, 1870, 1880, 1890],
  ...Object.fromEntries(WORLD_MAPS.map((m) => [m.id, WORLD_CENSUS_YEARS])),
};

export const CENSUS: Record<string, Record<string, number[]>> = {
  'trunk-lines-1865': {
    'new-york': [1109, 1420, 1892, 2484],
    albany: [62, 69, 91, 95],
    syracuse: [28, 43, 52, 88],
    rochester: [48, 62, 89, 134],
    buffalo: [81, 118, 155, 256],
    binghamton: [8, 12.7, 17.3, 35],
    elmira: [8.7, 15.9, 20.5, 30.9],
    hornellsville: [3, 4.5, 8.2, 10.9],
    dunkirk: [5, 5.2, 7.2, 9.4],
    erie: [9.4, 19.6, 27.7, 40.6],
    cleveland: [43, 93, 160, 261],
    toledo: [14, 32, 50, 81],
    detroit: [46, 80, 116, 206],
    chicago: [112, 299, 503, 1100],
    'fort-wayne': [10, 17.7, 26.9, 35.4],
    philadelphia: [565, 674, 847, 1047],
    harrisburg: [13, 23, 31, 39],
    pittsburgh: [78, 139, 235, 343],
    baltimore: [212, 267, 332, 434],
    cumberland: [7.3, 8, 10.7, 12.7],
    wheeling: [14, 19, 31, 35],
    columbus: [18.5, 31, 52, 88],
    cincinnati: [161, 216, 255, 297],
    indianapolis: [18.6, 48, 75, 105],
    // The 1870 count for St. Louis was padded; this is the corrected figure.
    'st-louis': [161, 270, 350, 451],
    titusville: [2, 8.6, 9, 8],
    scranton: [9.2, 35, 45.8, 75],
    williamsport: [5.7, 16, 18.9, 27],
    youngstown: [2.8, 8, 15.4, 33],
    akron: [3.5, 10, 16.5, 27.6],
    sandusky: [8.4, 13, 15.8, 18.5],
    oswego: [16.8, 20.9, 21.1, 21.8],
    kalamazoo: [6, 9.2, 11.9, 17.9],
    lansing: [3, 5.2, 8.3, 13.1],
    lafayette: [9.4, 13.5, 14.9, 16.2],
    springfield: [9.3, 17.4, 19.7, 24.9],
    peoria: [14, 22.8, 29.3, 41],
    utica: [22.5, 28.8, 33.9, 44],
    schenectady: [9.6, 11, 13.7, 19.9],
    poughkeepsie: [14.7, 20, 20.2, 22.2],
    ithaca: [6.8, 8.5, 9.1, 11.1],
    lockport: [13.5, 12.4, 13.5, 16],
    lancaster: [17.6, 20.2, 25.8, 32],
    reading: [23.2, 33.9, 43.3, 58.7],
    altoona: [3.6, 10.6, 19.7, 30.3],
    johnstown: [4.2, 6, 8.4, 21.8],
    meadville: [3.8, 7.1, 8.9, 9.5],
    'wilkes-barre': [4.3, 10.2, 23.3, 37.7],
    steubenville: [6.2, 8.1, 12.1, 13.4],
    zanesville: [9.2, 10, 18.1, 21],
    dayton: [20.1, 30.5, 38.7, 61.2],
    mansfield: [4.6, 8, 9.9, 13.5],
    lima: [2.7, 4.5, 7.6, 15.9],
    chillicothe: [7.6, 8.9, 10.9, 11.3],
    'terre-haute': [8.6, 16.1, 26, 30.2],
    evansville: [11.5, 21.8, 29.3, 50.7],
    'richmond-in': [6.6, 9.4, 12.7, 16.6],
    'south-bend': [3.8, 7.2, 13.3, 21.8],
    vincennes: [3.9, 5.4, 7.7, 8.9],
    joliet: [7.1, 7.3, 11.7, 23.3],
    bloomington: [7, 14.6, 17.2, 20.5],
    galesburg: [4.9, 10.2, 11.4, 15.3],
    jackson: [4.8, 11.4, 16.1, 20.8],
    'ann-arbor': [5.1, 7.4, 8.1, 9.4],
    frederick: [8.1, 8.5, 8.7, 8.2],
    hagerstown: [4.1, 5.8, 6.6, 10.1],
    parkersburg: [2.5, 5.5, 6.6, 8.4],
    boston: [178, 251, 363, 448],
    providence: [51, 69, 105, 132],
    'new-haven': [39, 51, 63, 81],
    hartford: [29, 37, 42, 53],
    portland: [26, 31, 34, 36],
    worcester: [25, 41, 58, 85],
    'springfield-ma': [15.2, 26.7, 33.3, 44.2],
    pittsfield: [8, 11.1, 13.4, 17.3],
    lowell: [36.8, 40.9, 59.5, 78],
    'concord-nh': [10.9, 12.2, 13.8, 17],
    bridgeport: [13.3, 19, 27.6, 48.9],
    'new-london': [10.1, 9.6, 10.5, 13.8],
    'burlington-vt': [7.7, 14.4, 11.4, 14.6],
    // Canada counted in 1861, 1871, 1881 and 1891.
    montreal: [90, 107, 141, 217],
    toronto: [45, 56, 86, 181],
    hamilton: [19, 26.7, 35.9, 48.9],
    'london-on': [11.5, 15.8, 19.7, 31.9],
    kingston: [13.7, 12.4, 14.1, 19.3],
    sarnia: [2.5, 2.9, 3.9, 6.7],
    'richmond-va': [38, 51, 64, 81],
    norfolk: [14.6, 19.2, 21.9, 34.9],
    petersburg: [18.3, 18.9, 21.7, 22.7],
    lynchburg: [6.9, 6.8, 15.9, 19.7],
    charlottesville: [3, 2.8, 2.7, 5.6],
    staunton: [4, 5.1, 6.7, 7],
    'jacksons-river': [0.3, 0.4, 0.6, 2.5],
    lewisburg: [0.9, 0.9, 0.9, 1.0],
    fredericksburg: [5, 4, 5, 4.5],
    alexandria: [109, 140, 190, 245],
    grafton: [1.5, 3, 3.1, 3.2],
    'charleston-wv': [1.5, 3.2, 4.2, 6.7],
    louisville: [68, 101, 124, 161],
    'lexington-ky': [9.5, 14.8, 16.7, 21.6],
    milwaukee: [45, 71, 116, 204],
    madison: [6.6, 9.2, 10.3, 13.4],
    'grand-rapids': [8.1, 16.5, 32, 60],
    'grand-haven': [1.6, 3.1, 4.9, 5],
    troy: [39.2, 46.5, 56.7, 60.9],
    pottsville: [9.4, 12.4, 13.3, 14.1],
    'mauch-chunk': [2.7, 3.8, 3.8, 4.1],
    connellsville: [1.3, 1.3, 3.6, 5.6],
    martinsburg: [3.4, 4.9, 6.3, 7.2],
    ironton: [3.7, 5.7, 8.9, 10.9],
    'east-st-louis': [2, 5.6, 9.2, 15.2],
    'madison-in': [8.1, 10.7, 8.9, 8.9],
    logansport: [4.3, 8.9, 11.2, 13.3],
    'michigan-city': [3.3, 4, 7.4, 10.8],
    alton: [6.3, 8.7, 8.9, 10.3],
    rockford: [7, 11, 13.1, 23.6],
    'aurora-il': [6, 11.2, 11.9, 19.7],
    'rock-island': [5.1, 7.9, 11.7, 13.6],
    'decatur-il': [3.8, 7.2, 9.5, 16.8],
    ottawa: [14.7, 21.5, 27.4, 44.2],
    'st-catharines': [6.3, 7.9, 9.6, 9.2],
    brantford: [6.3, 8.1, 9.6, 12.8],
    guelph: [5.1, 6.9, 9.9, 10.5],
  },
  'ny-central-1853': {
    'new-york': [655, 1109, 1420, 1892],
    newburgh: [11.4, 15.2, 17.3, 18],
    poughkeepsie: [13.9, 14.7, 20.1, 20.2],
    hudson: [6.3, 7.2, 8.6, 8.7],
    albany: [50.8, 62.4, 69.4, 90.8],
    troy: [28.8, 39.2, 46.5, 56.7],
    chatham: [2, 2.3, 2.5, 2.6],
    saratoga: [4.7, 7.4, 8.5, 10.8],
    schenectady: [8.9, 9.6, 11, 13.7],
    utica: [17.6, 22.5, 28.8, 33.9],
    rome: [7.9, 9, 11, 12.2],
    syracuse: [22.3, 28.1, 43.1, 51.8],
    auburn: [9.5, 10, 17.2, 21.9],
    geneva: [4.5, 5, 5.5, 5.9],
    canandaigua: [6, 7.1, 7.3, 7],
    rochester: [36.4, 48.2, 62.4, 89.4],
    batavia: [4.5, 4.7, 4.9, 5],
    attica: [2, 2.1, 2.2, 2.3],
    lockport: [12.3, 13.5, 12.4, 13.5],
    'niagara-falls': [3, 4, 4.5, 5],
    buffalo: [42.3, 81.1, 117.7, 155.1],
    oswego: [12.2, 16.8, 20.9, 21.1],
    watertown: [7.2, 7.6, 9.3, 10.7],
    'port-jervis': [2.5, 4, 6.4, 8.7],
    binghamton: [6, 8.3, 12.7, 17.3],
    elmira: [8.2, 8.7, 15.9, 20.5],
    corning: [3, 4, 4, 4.8],
    hornellsville: [2, 3, 4.5, 8.2],
    dunkirk: [2.5, 5, 5.2, 7.2],
    erie: [5.9, 9.4, 19.6, 27.7],
    cleveland: [17, 43.4, 92.8, 160.1],
    boston: [137, 178, 251, 363],
    worcester: [17, 25, 41, 58],
    'springfield-ma': [11.8, 15.2, 26.7, 33.3],
    pittsfield: [5.9, 8, 11.1, 13.4],
    hartford: [13.6, 29.2, 37.2, 42],
    'new-haven': [20.3, 39.3, 50.8, 62.9],
    ithaca: [4, 6.8, 8.5, 9.1],
    ogdensburg: [7, 7.4, 10.1, 10.3],
    scranton: [3, 9.2, 35, 45.8],
    kingston: [6, 10, 21, 18.3],
    cooperstown: [1.5, 1.6, 2, 2.2],
    jamestown: [2.5, 3, 5.3, 9.4],
    'glens-falls': [3.4, 4.5, 6.0, 8.5],
    plattsburgh: [5.6, 5.6, 6.0, 8.3],
    potsdam: [2.8, 3, 3.5, 4],
    cortland: [2.5, 3, 4, 8],
    'norwich-ny': [3.5, 4, 4.3, 5],
    'penn-yan': [3.8, 4, 4, 4.3],
    'bath-ny': [2, 2.3, 2.4, 2.8],
    dansville: [3.5, 3.6, 3.7, 3.6],
    geneseo: [2, 2.1, 2.4, 2.7],
    malone: [5, 5.5, 6.6, 7.6],
    'delhi-ny': [1.5, 1.6, 1.7, 1.9],
    oneonta: [1, 1.3, 2.4, 4.4],
    carbondale: [4.9, 5.6, 6.4, 7.7],
    'wilkes-barre': [2.7, 4.3, 10.2, 23],
    towanda: [1.5, 2.1, 2.7, 3.8],
    meadville: [2.6, 3.7, 7.1, 8.9],
    'warren-pa': [1, 2, 2.7, 4.3],
    'new-london': [8.9, 10.1, 9.6, 10.5],
    danbury: [5, 7.2, 8.8, 11.7],
    waterbury: [5.1, 10, 13, 17.8],
    'northampton-ma': [5.3, 6.8, 10.2, 12.2],
    akron: [3.3, 3.5, 10, 16.5],
    ...NYC_MORE_CENSUS,
  },
  'railway-mania-1844': MANIA_CENSUS,
  'indiana-1840': {
    ...NEIGHBOUR_CENSUS,
    madison: [3.8, 8, 8.1, 10.7],
    lawrenceburg: [2, 2.7, 3.2, 3.2],
    'new-albany': [4.2, 8.2, 12.6, 15.4],
    jeffersonville: [0.9, 2.1, 4, 7.3],
    evansville: [2.1, 3.2, 11.5, 21.8],
    indianapolis: [2.7, 8.1, 18.6, 48.2],
    columbus: [0.8, 1, 1.8, 3.4],
    franklin: [0.9, 1.3, 2, 2.7],
    shelbyville: [1, 1.5, 2.5, 2.7],
    greensburg: [0.9, 1, 1.6, 2],
    greenfield: [0.4, 0.6, 1, 1.2],
    greencastle: [1, 1.3, 1.9, 3.2],
    bloomington: [1, 1.3, 1.6, 1.9],
    bedford: [0.7, 0.8, 1, 1.4],
    salem: [1, 1.1, 1.3, 1.3],
    brookville: [0.9, 1.1, 1.5, 1.7],
    connersville: [1.1, 1.4, 2.1, 2.5],
    richmond: [2.1, 3.2, 6.6, 9.4],
    'new-castle': [0.6, 0.8, 1.3, 2],
    muncie: [0.4, 0.7, 1.8, 3],
    anderson: [0.4, 0.6, 1, 3.1],
    'union-city': [0.2, 0.4, 1, 2.1],
    noblesville: [0.5, 0.7, 0.9, 1.4],
    kokomo: [0.15, 0.6, 1.3, 2.2],
    lebanon: [0.4, 0.6, 0.9, 1.6],
    crawfordsville: [1.3, 1.5, 1.9, 3.7],
    'fort-wayne': [2.1, 4.3, 10.4, 17.7],
    huntington: [0.5, 0.9, 1.6, 2.9],
    wabash: [0.4, 0.8, 1.5, 2.8],
    peru: [0.8, 1.3, 2, 3.6],
    logansport: [1.6, 2.4, 4.3, 8.9],
    delphi: [0.8, 1.2, 1.6, 2.3],
    lafayette: [2.5, 6.1, 9.4, 13.5],
    'terre-haute': [1.6, 4.1, 8.6, 16.1],
    vincennes: [2.1, 2.1, 4, 5.4],
    princeton: [0.8, 1, 1.4, 1.8],
    'michigan-city': [0.7, 1, 3.3, 4],
    laporte: [1, 2, 5, 6.6],
    valparaiso: [0.3, 0.6, 1.7, 2.8],
    'south-bend': [0.7, 1.7, 3.8, 7.2],
    elkhart: [0.25, 0.5, 1, 3.3],
    goshen: [0.6, 0.9, 2, 3.1],
    warsaw: [0.3, 0.5, 1.2, 2.2],
    plymouth: [0.3, 0.5, 1, 2.5],
    cincinnati: [46, 115, 161, 216],
    dayton: [6.1, 11, 20, 30],
    'columbus-oh': [6, 17.9, 18.6, 31.3],
    bellefontaine: [1, 1.2, 2.6, 3.2],
    lima: [0.7, 0.8, 2.4, 4.5],
    toledo: [1.2, 3.8, 13.8, 31.6],
    monroe: [2, 2.8, 3.9, 5.1],
    adrian: [1.8, 3, 6.2, 8.4],
    hillsdale: [0.4, 0.9, 2.7, 3.5],
    niles: [1, 1.5, 2.8, 4.6],
    kalamazoo: [1.4, 2.5, 6.1, 9.2],
    chicago: [4.5, 30, 112, 299],
    danville: [0.7, 0.9, 1.6, 4.8],
    mattoon: [0.1, 0.2, 1.8, 4.1],
    olney: [0.15, 0.3, 1, 2.4],
    louisville: [21, 43, 68, 101],
    rushville: [0.6, 1.1, 1.7, 2.1],
    knightstown: [0.5, 1, 1.5, 1.6],
    martinsville: [0.4, 0.8, 1, 1.5],
    'rising-sun': [1, 1.3, 1.6, 1.8],
    vevay: [0.9, 1.1, 1.6, 1.5],
    corydon: [0.7, 0.8, 0.9, 1],
    paoli: [0.5, 0.6, 0.7, 0.8],
    spencer: [0.3, 0.5, 0.7, 1.1],
    rockville: [0.6, 0.9, 1.2, 1.2],
    covington: [0.5, 0.7, 0.8, 1],
    attica: [0.6, 1, 1.7, 2],
    frankfort: [0.3, 0.6, 1.3, 1.3],
    tipton: [0.1, 0.3, 0.6, 1.3],
    'rochester-in': [0.3, 0.6, 1, 1.5],
    bluffton: [0.2, 0.4, 1.1, 1.4],
    'decatur-in': [0.2, 0.4, 0.9, 1.1],
    'portland-in': [0.2, 0.3, 0.6, 1],
    'winchester-in': [0.5, 0.8, 1.3, 1.5],
    'hartford-city': [0.1, 0.3, 0.9, 1.4],
    brownstown: [0.3, 0.4, 0.6, 0.8],
    'washington-in': [0.8, 1, 1.8, 2.9],
    jasper: [0.3, 0.5, 0.9, 1.1],
    'mount-vernon': [0.6, 1, 1.9, 2.9],
    boonville: [0.3, 0.5, 0.9, 1.3],
    rockport: [0.4, 0.7, 1.2, 1.7],
    auburn: [0.2, 0.4, 0.8, 1.3],
    angola: [0.2, 0.4, 0.8, 1.3],
    'columbia-city': [0.1, 0.3, 0.7, 1.6],
    'monticello-in': [0.2, 0.4, 0.7, 1.1],
    'rensselaer': [0.1, 0.3, 0.6, 0.9],
    'winamac': [0.1, 0.2, 0.5, 0.8],
    'knox': [0.05, 0.1, 0.3, 0.5],
    'oxford-in': [0.1, 0.3, 0.4, 0.5],
    'burlington-in': [0.25, 0.3, 0.4, 0.4],
    'monon': [0.05, 0.05, 0.3, 0.5],
    'medaryville': [0.05, 0.05, 0.25, 0.4],
    'remington': [0.05, 0.05, 0.1, 0.6],
    'kentland': [0.05, 0.05, 0.1, 0.4],
    'royal-center': [0.1, 0.2, 0.3, 0.4],
    'bremen': [0.1, 0.2, 0.4, 0.6],
    'lowell': [0.05, 0.1, 0.3, 0.5],
    'hobart': [0.05, 0.1, 0.3, 0.6],
    'williamsport-in': [0.3, 0.5, 0.7, 0.9],
    'nashville-in': [0.1, 0.2, 0.3, 0.3],
    'charlestown': [0.6, 0.8, 1.0, 1.1],
    'bowling-green-in': [0.2, 0.3, 0.4, 0.4],
    'leavenworth': [0.2, 0.4, 0.6, 0.7],
    'marion-in': [0.2, 0.5, 0.8, 1.7],
    'bloomfield-in': [0.2, 0.4, 0.6, 0.8],
    'danville-in': [0.3, 0.6, 1.0, 1.2],
    'lagrange': [0.1, 0.3, 0.6, 0.9],
    'cannelton': [0.05, 0.8, 2.2, 2.3],
    'petersburg': [0.2, 0.4, 0.6, 0.7],
    'versailles': [0.2, 0.3, 0.4, 0.5],
    'lexington-in': [0.3, 0.4, 0.4, 0.4],
    'liberty-in': [0.3, 0.5, 0.6, 0.7],
    'newport-in': [0.2, 0.3, 0.4, 0.5],
    'mishawaka': [0.6, 1.0, 1.5, 2.6],
    'kendallville': [0.05, 0.1, 1.2, 2.2],
    'ligonier': [0.05, 0.1, 0.5, 1.0],
    'brazil-in': [0.05, 0.1, 0.4, 2.2],
    'seymour': [0.05, 0.05, 0.9, 2.4],
    'new-harmony': [0.8, 0.8, 0.8, 0.8],
    'mooresville-in': [0.4, 0.6, 0.8, 0.9],
    'north-vernon': [0.6, 0.7, 0.9, 1.2],
    'batesville': [0.05, 0.05, 0.4, 0.6],
    'thorntown': [0.3, 0.5, 0.8, 1.0],
    'pendleton-in': [0.3, 0.5, 0.6, 0.8],
    'alexandria-in': [0.1, 0.2, 0.4, 0.6],
    'hagerstown-in': [0.4, 0.7, 0.9, 1.0],
    'dublin-in': [0.4, 0.6, 0.8, 0.9],
    'napoleon-in': [0.3, 0.4, 0.4, 0.4],
    'hope-in': [0.2, 0.3, 0.4, 0.4],
    'orleans-in': [0.4, 0.6, 0.8, 0.9],
    'gosport': [0.2, 0.3, 0.6, 0.6],
    'bainbridge-in': [0.1, 0.3, 0.4, 0.4],
    'waveland': [0.2, 0.3, 0.5, 0.5],
    'clinton-in': [0.3, 0.5, 0.6, 0.8],
    'perrysville': [0.4, 0.6, 0.7, 0.6],
    'carlisle-in': [0.3, 0.4, 0.5, 0.5],
    'merom': [0.3, 0.4, 0.4, 0.4],
    'worthington-in': [0.2, 0.4, 0.6, 0.8],
    'huntingburg': [0.05, 0.2, 0.5, 0.9],
    'troy-in': [0.4, 0.5, 0.6, 0.6],
    'new-carlisle': [0.2, 0.4, 0.5, 0.6],
    'roanoke-in': [0.1, 0.2, 0.4, 0.5],
    'north-manchester': [0.2, 0.4, 0.7, 1.0],
    'new-haven-in': [0.05, 0.2, 0.5, 0.9],
    'montpelier-in': [0.2, 0.3, 0.4, 0.5],
    'greentown': [0.05, 0.1, 0.3, 0.4],
  },
  // The West. Towns founded after 1860 carry the few hundred people the map gives them as their first figure.
  'pacific-race-1864': {
    chicago: [112, 299, 503, 1100], milwaukee: [45, 71, 116, 204], madison: [6.6, 9.2, 10.3, 13.4], freeport: [7, 7.9, 8.5, 10.2],
    galesburg: [5, 10.2, 11.4, 15.3], quincy: [14, 24, 27, 31], 'la-crosse': [3.9, 7.8, 14.5, 25], 'prairie-du-chien': [2.4, 2.7, 2.8, 3.1],
    'st-paul': [13, 33, 88, 297], duluth: [0.2, 3.1, 0.8, 33], 'st-louis': [161, 311, 350, 452], dubuque: [13, 18.4, 22.3, 30.3],
    clinton: [2.5, 6.1, 9.1, 13.6], davenport: [16, 27, 33, 40], burlington: [6.7, 14.9, 19.5, 22.6], 'iowa-city': [5.2, 5.9, 7.1, 7],
    'cedar-rapids': [1.8, 5.9, 10.1, 18], 'cedar-falls': [1.6, 3.1, 3, 3.5], marshalltown: [1, 3.2, 6.2, 8.9], 'des-moines': [3.9, 12, 22.4, 50],
    'sioux-city': [0.8, 3.4, 7.4, 37.8], 'council-bluffs': [2, 10, 18.1, 21.5], ottumwa: [1.6, 5.2, 9, 14], hannibal: [6.5, 10.1, 11.1, 12.9],
    'st-joseph': [8.9, 19.6, 32.4, 52], 'kansas-city': [4.4, 32.3, 55.8, 132], sedalia: [1, 4.6, 9.6, 14], 'jefferson-city': [3.1, 4.4, 5.3, 6.7],
    atchison: [2.6, 7.1, 15.1, 13.9], leavenworth: [7.4, 17.9, 16.5, 19.8], lawrence: [1.6, 8.3, 8.5, 9.9], topeka: [0.8, 5.8, 15.5, 31],
    wichita: [0.1, 0.7, 4.9, 23.9], abilene: [0.1, 0.3, 2.4, 3.5], 'dodge-city': [0.1, 0.1, 1, 1.8], omaha: [1.9, 16.1, 30.5, 140],
    lincoln: [0.1, 2.4, 13, 55], denver: [4.7, 4.8, 35.6, 106], pueblo: [0.4, 0.7, 3.2, 24.6], cheyenne: [0.1, 1.5, 3.5, 11.7],
    laramie: [0.1, 0.8, 2.7, 6.4], ogden: [1.5, 3.1, 6.1, 14.9], 'salt-lake-city': [8.2, 12.9, 20.8, 44.8], 'virginia-city': [4, 7, 10.9, 8.5],
    reno: [0.1, 1, 1.3, 3.6], sacramento: [13.8, 16.3, 21.4, 26.4], stockton: [3.7, 10.1, 10.3, 14.4], oakland: [1.5, 10.5, 34.6, 48.7],
    'san-francisco': [57, 149, 234, 299], 'san-jose': [4.6, 9.1, 12.6, 18.1], marysville: [4.7, 4.7, 4.3, 3.9], 'los-angeles': [4.4, 5.7, 11.2, 50.4],
    'san-diego': [0.7, 2.3, 2.6, 16.2], portland: [2.9, 8.3, 17.6, 46.4], seattle: [0.3, 1.1, 3.5, 42.8], tacoma: [0.05, 0.1, 1.1, 36],
    'walla-walla': [1.4, 1.4, 3.6, 4.7], helena: [0.3, 3.1, 3.6, 13.8], 'santa-fe': [4.6, 4.8, 6.6, 6.2], albuquerque: [1.6, 1.3, 2.3, 3.8],
    boise: [1, 1, 1.9, 2.3], bismarck: [0.05, 0.05, 1.8, 2.2], fargo: [0.05, 0.05, 2.7, 5.7],
  },
};

/**
 * Immigrants landed each year, in thousands. For the United States, arrivals
 * at all ports by the Treasury's count; for Britain, the Irish who crossed to
 * Liverpool and the Clyde, which the famine of 1846 swelled beyond anything
 * seen before.
 */
export const ARRIVALS: Record<string, Record<number, number>> = {
  'trunk-lines-1865': {
    1860: 154, 1861: 92, 1862: 92, 1863: 176, 1864: 193, 1865: 248, 1866: 319, 1867: 316, 1868: 282, 1869: 353,
    1870: 387, 1871: 321, 1872: 405, 1873: 460, 1874: 313, 1875: 227, 1876: 170, 1877: 142, 1878: 138, 1879: 178,
    1880: 457, 1881: 669, 1882: 789, 1883: 603, 1884: 519, 1885: 395, 1886: 334, 1887: 490, 1888: 547, 1889: 444,
    1890: 455, 1891: 560, 1892: 580, 1893: 440, 1894: 286, 1895: 259, 1896: 343, 1897: 231, 1898: 229, 1899: 312,
  },
  'ny-central-1853': {
    1850: 370, 1851: 380, 1852: 372, 1853: 368, 1854: 428, 1855: 201, 1856: 200, 1857: 251, 1858: 123, 1859: 121,
    1860: 154, 1861: 92, 1862: 92, 1863: 176, 1864: 193, 1865: 248, 1866: 319, 1867: 316, 1868: 282, 1869: 353,
    1870: 387, 1871: 321, 1872: 405, 1873: 460, 1874: 313, 1875: 227, 1876: 170, 1877: 142, 1878: 138, 1879: 178,
  },
  'railway-mania-1844': {
    1841: 50, 1842: 50, 1843: 55, 1844: 60, 1845: 70, 1846: 110, 1847: 300, 1848: 220, 1849: 240, 1850: 170,
    1851: 160, 1852: 130, 1853: 100, 1854: 90, 1855: 70, 1856: 60, 1857: 60, 1858: 55, 1859: 55, 1860: 55,
    1861: 55, 1862: 60, 1863: 60, 1864: 55, 1865: 55, 1866: 50, 1867: 50, 1868: 50, 1869: 50, 1870: 50,
  },
  'indiana-1840': {
    1840: 84, 1841: 80, 1842: 104, 1843: 52, 1844: 78, 1845: 114, 1846: 154, 1847: 235, 1848: 227, 1849: 297,
    1850: 370, 1851: 379, 1852: 371, 1853: 368, 1854: 428, 1855: 200, 1856: 200, 1857: 251, 1858: 123, 1859: 121,
    1860: 154, 1861: 92, 1862: 92, 1863: 176, 1864: 193, 1865: 248, 1866: 319, 1867: 316, 1868: 282, 1869: 353,
    1870: 387, 1871: 321, 1872: 405, 1873: 460, 1874: 313, 1875: 227, 1876: 170, 1877: 142, 1878: 138, 1879: 178,
  },
};

/**
 * The tide of settlers moving west, against its usual strength: land entries
 * and the westward fares, which ran high after the war, fell away in the
 * hard times after 1873 and the grasshopper years, and came back strongly
 * from 1879. In Britain, the drift of country people to the mill towns, which
 * the hungry forties pushed hard.
 */
export const SETTLERS: Record<string, Record<number, number>> = {
  'trunk-lines-1865': {
    1860: 0.9, 1861: 0.5, 1862: 0.5, 1863: 0.6, 1864: 0.7, 1865: 0.85, 1866: 1.05, 1867: 1.1, 1868: 1.2, 1869: 1.3,
    1870: 1.3, 1871: 1.25, 1872: 1.2, 1873: 1.0, 1874: 0.75, 1875: 0.65, 1876: 0.7, 1877: 0.8, 1878: 1.05, 1879: 1.3,
    1880: 1.4, 1881: 1.4, 1882: 1.35, 1883: 1.25, 1884: 1.1, 1885: 0.95, 1886: 0.95, 1887: 1.0, 1888: 0.95, 1889: 0.9,
  },
  'ny-central-1853': {
    1850: 1.1, 1851: 1.15, 1852: 1.2, 1853: 1.25, 1854: 1.35, 1855: 1.3, 1856: 1.35, 1857: 1.0, 1858: 0.7, 1859: 0.75,
    1860: 0.9, 1861: 0.5, 1862: 0.5, 1863: 0.6, 1864: 0.7, 1865: 0.85, 1866: 1.05, 1867: 1.1, 1868: 1.2, 1869: 1.3,
    1870: 1.3, 1871: 1.25, 1872: 1.2, 1873: 1.0, 1874: 0.75, 1875: 0.65, 1876: 0.7, 1877: 0.8, 1878: 1.05, 1879: 1.3,
  },
  'railway-mania-1844': {
    1841: 0.9, 1842: 1.1, 1843: 1.0, 1844: 0.95, 1845: 1.0, 1846: 1.15, 1847: 1.25, 1848: 1.1, 1849: 1.05, 1850: 1.0,
  },
  'indiana-1840': {
    1840: 0.8, 1841: 0.8, 1842: 0.85, 1843: 0.9, 1844: 1.0, 1845: 1.05, 1846: 1.1, 1847: 1.1, 1848: 1.05, 1849: 1.15,
    1850: 1.2, 1851: 1.2, 1852: 1.25, 1853: 1.25, 1854: 1.3, 1855: 1.15, 1856: 1.1, 1857: 1.0, 1858: 0.75, 1859: 0.8,
    1860: 0.9, 1861: 0.5, 1862: 0.5, 1863: 0.6, 1864: 0.7, 1865: 0.85, 1866: 1.05, 1867: 1.1, 1868: 1.2, 1869: 1.3,
  },
};
// The Gateway to Chicago follows Railroad Fever's tides, and the trunk line country's after them.
CENSUS['gateway-1847'] = { ...CENSUS['indiana-1840']!, ...GATEWAY_CENSUS };
// A town folded into its neighbour on the Gateway map counts its people there.
for (const [cut, into] of Object.entries(GATEWAY_FOLDED)) {
  const gw = CENSUS['gateway-1847']!, a = gw[into], b = gw[cut];
  if (a && b) gw[into] = a.map((n, i) => n + (b[i] ?? 0));
}
ARRIVALS['gateway-1847'] = ARRIVALS['indiana-1840']!;
SETTLERS['gateway-1847'] = { ...SETTLERS['trunk-lines-1865']!, ...SETTLERS['indiana-1840']! };
// The South hears of the trunk line country's arrivals, though few of them come south.
CENSUS['south-1865'] = SOUTH_CENSUS;
ARRIVALS['south-1865'] = ARRIVALS['trunk-lines-1865']!;
SETTLERS['south-1865'] = SETTLERS['trunk-lines-1865']!;
// The West hears of the same arrivals and moves with the same tide as the trunk line country.
ARRIVALS['pacific-race-1864'] = ARRIVALS['trunk-lines-1865']!;
SETTLERS['pacific-race-1864'] = SETTLERS['trunk-lines-1865']!;

CENSUS_YEARS['germany-1844'] = GERMAN_CENSUS_YEARS;
CENSUS['germany-1844'] = GERMAN_CENSUS;
// Germany sent people out rather than took them in: the emigrants by sea, in thousands, as the ports counted them.
ARRIVALS['germany-1844'] = {
  1843: 23, 1844: 44, 1845: 67, 1846: 95, 1847: 110, 1848: 59, 1849: 60, 1850: 82, 1851: 79, 1852: 146, 1853: 141, 1854: 215,
  1855: 77, 1856: 71, 1857: 92, 1858: 44, 1859: 37, 1860: 48, 1861: 31, 1862: 27, 1863: 33, 1864: 48, 1865: 84,
};
// Country people going to the towns: a flood in the good fifties, a trickle in the hungry years before.
SETTLERS['germany-1844'] = {
  1843: 1.0, 1844: 1.0, 1845: 1.0, 1846: 0.95, 1847: 0.85, 1848: 0.75, 1849: 0.85, 1850: 0.9, 1851: 0.95, 1852: 1.0, 1853: 1.1, 1854: 1.1,
  1855: 1.15, 1856: 1.25, 1857: 1.2, 1858: 0.95, 1859: 0.85, 1860: 0.95, 1861: 1.05, 1862: 1.1, 1863: 1.15, 1864: 1.15, 1865: 1.2,
};

/** Where the immigrants land: each port's share of all arrivals. */
export const LANDINGS: Record<string, Record<string, number>> = {
  // In Germany, where the emigrants sail from.
  'germany-1844': { bremen: 0.6, hamburg: 0.3 },
  'trunk-lines-1865': { 'new-york': 0.72, boston: 0.07, philadelphia: 0.05, baltimore: 0.06, montreal: 0.04, portland: 0.01 },
  'ny-central-1853': { 'new-york': 0.75, boston: 0.12 },
  'railway-mania-1844': { liverpool: 0.6, glasgow: 0.2, london: 0.08, greenock: 0.04, bristol: 0.03, cardiff: 0.03, birkenhead: 0.02 },
  'indiana-1840': { cincinnati: 0.05, chicago: 0.03, louisville: 0.015, toledo: 0.01 },
  'gateway-1847': { 'east-erie': 0.5, 'east-pennsylvania': 0.06, 'east-baltimore': 0.05, chicago: 0.05, buffalo: 0.04, 'st-louis': 0.04, milwaukee: 0.03, cincinnati: 0.03 },
  'south-1865': { baltimore: 0.04, 'new-orleans': 0.02, galveston: 0.01, charleston: 0.003, savannah: 0.002 },
  // The West: those who come on from the eastern ports, and the Chinese who land at San Francisco.
  'pacific-race-1864': { chicago: 0.14, 'st-louis': 0.04, milwaukee: 0.03, 'san-francisco': 0.04 },
};

/** Where immigrants pass through, the place that receives them by name. */
export const LANDING_PLACE: Record<string, Record<string, string>> = {
  'germany-1844': { bremen: 'Bremen', hamburg: 'Hamburg' },
  'trunk-lines-1865': { 'new-york': 'Castle Garden', boston: 'the Boston wharves', philadelphia: 'the Philadelphia docks', baltimore: 'Locust Point', montreal: 'the St. Lawrence quays', portland: 'the Portland wharves' },
  'ny-central-1853': { 'new-york': 'Castle Garden', boston: 'the Boston wharves' },
  'railway-mania-1844': { liverpool: 'the Clarence Dock', glasgow: 'the Broomielaw', london: 'the London docks', greenock: 'the Greenock quays', bristol: 'the Bristol quays', cardiff: 'the Cardiff docks', birkenhead: 'the Birkenhead ferries' },
  'indiana-1840': { cincinnati: 'the Cincinnati landing', chicago: 'the Chicago wharves', louisville: 'the Louisville landing', toledo: 'the Toledo wharves' },
  'gateway-1847': { 'east-erie': 'Castle Garden', 'east-pennsylvania': 'the Philadelphia docks', 'east-baltimore': 'Locust Point', chicago: 'the Chicago wharves', buffalo: 'the Buffalo docks', 'st-louis': 'the St. Louis levee', milwaukee: 'the Milwaukee docks', cincinnati: 'the Cincinnati landing' },
  'south-1865': { baltimore: 'Locust Point', 'new-orleans': 'the New Orleans levee', galveston: 'the Galveston wharves', charleston: 'the Charleston wharves', savannah: 'the Savannah bluff' },
  'pacific-race-1864': { chicago: 'the emigrant trains at Chicago', 'st-louis': 'the St. Louis levee', milwaukee: 'the Milwaukee docks', 'san-francisco': 'the Pacific Mail wharf' },
};
for (const m of WORLD_MAPS) CENSUS[m.id] = Object.fromEntries(m.cities.map(([id, , , , , people]) => [`${m.prefix}-${id}`, people]));

// Japan by its own counts, which begin with the prefectures' returns of 1880.
CENSUS_YEARS[japan.id] = japan.censusYears!;
CENSUS[japan.id] = Object.fromEntries(japan.cities.map(([id, , , , , people]) => [`${japan.prefix}-${id}`, people]));
// Country people who left home for good, in thousands: those the deflation sold up, and then those the mills sent for. Round figures from the growth of the towns.
ARRIVALS[japan.id] = { 1880: 200, 1881: 200, 1882: 190, 1883: 200, 1884: 220, 1885: 230, 1886: 230, 1887: 250, 1888: 270, 1889: 270, 1890: 230, 1891: 240, 1892: 260, 1893: 270, 1894: 270, 1895: 300, 1896: 320, 1897: 320, 1898: 300, 1899: 330, 1900: 320, 1901: 300, 1902: 310, 1903: 310, 1904: 280, 1905: 310, 1906: 390, 1907: 380, 1908: 330, 1909: 340, 1910: 360, 1911: 380, 1912: 380, 1913: 370, 1914: 350, 1915: 370, 1916: 450, 1917: 520, 1918: 560, 1919: 580, 1920: 480, 1921: 420, 1922: 430, 1923: 440, 1924: 520, 1925: 520, 1926: 500, 1927: 460, 1928: 480, 1929: 470, 1930: 380, 1931: 360, 1932: 400, 1933: 440, 1934: 480, 1935: 500, 1936: 510, 1937: 540, 1938: 560, 1939: 600, 1940: 600, 1941: 560, 1942: 500, 1943: 440, 1944: 200, 1945: 60 };
SETTLERS[japan.id] = { 1880: 1.0, 1881: 0.95, 1882: 0.9, 1883: 0.85, 1884: 0.85, 1885: 0.9, 1886: 1.0, 1887: 1.15, 1888: 1.25, 1889: 1.2, 1890: 0.95, 1891: 1.0, 1892: 1.1, 1893: 1.15, 1894: 1.05, 1895: 1.2, 1896: 1.3, 1897: 1.25, 1898: 1.05, 1899: 1.15, 1900: 1.05, 1901: 0.95, 1902: 1.0, 1903: 1.0, 1904: 0.85, 1905: 1.0, 1906: 1.3, 1907: 1.2, 1908: 0.95, 1909: 1.0, 1910: 1.05, 1911: 1.1, 1912: 1.1, 1913: 1.05, 1914: 0.95, 1915: 1.0, 1916: 1.15, 1917: 1.3, 1918: 1.35, 1919: 1.4, 1920: 1.05, 1921: 0.95, 1922: 1.0, 1923: 1.0, 1924: 1.05, 1925: 1.05, 1926: 1.0, 1927: 0.9, 1928: 0.95, 1929: 0.95, 1930: 0.75, 1931: 0.75, 1932: 0.8, 1933: 0.9, 1934: 1.0, 1935: 1.0, 1936: 1.0, 1937: 1.05, 1938: 1.05, 1939: 1.1, 1940: 1.05, 1941: 1.0, 1942: 0.95, 1943: 0.85, 1944: 0.5, 1945: 0.3 };
LANDINGS[japan.id] = { 'jp-tokyo': 0.35, 'jp-osaka': 0.18, 'jp-yokohama': 0.07, 'jp-kobe': 0.07, 'jp-hakodate': 0.03, 'jp-otaru': 0.02 };
LANDING_PLACE[japan.id] = { 'jp-tokyo': 'Tokyo', 'jp-osaka': 'Osaka' };

// The Railway Interest goes on from the Mania's tables to the census of 1911.
CENSUS_YEARS['railway-interest-1848'] = BRITISH_CENSUS_YEARS;
CENSUS['railway-interest-1848'] = BRITISH_CENSUS;
// The Irish who came over to Britain, in thousands: the tail of the famine, then a few tens of thousands a year.
ARRIVALS['railway-interest-1848'] = {
  ...ARRIVALS['railway-mania-1844'],
  1871: 45, 1872: 45, 1873: 45, 1874: 45, 1875: 40, 1876: 40, 1877: 40, 1878: 40, 1879: 40, 1880: 45, 1881: 40, 1882: 35, 1883: 35, 1884: 30, 1885: 25,
};
// Country people going to the towns: strong while the railways and the mills hired, and stronger when the price of corn fell after 1875.
SETTLERS['railway-interest-1848'] = {
  ...SETTLERS['railway-mania-1844'],
  1851: 1.05, 1852: 1.0, 1853: 1.05, 1854: 1.0, 1855: 0.95, 1856: 1.0, 1857: 0.95, 1858: 0.9, 1859: 1.0, 1860: 1.05, 1861: 1.0, 1862: 0.9, 1863: 1.0, 1864: 1.1, 1865: 1.15, 1866: 1.05,
  1867: 0.9, 1868: 0.95, 1869: 1.0, 1870: 1.1, 1871: 1.2, 1872: 1.25, 1873: 1.2, 1874: 1.15, 1875: 1.1, 1876: 1.1, 1877: 1.05, 1878: 1.0, 1879: 0.95, 1880: 1.05,
};
LANDINGS['railway-interest-1848'] = LANDINGS['railway-mania-1844']!;
LANDING_PLACE['railway-interest-1848'] = LANDING_PLACE['railway-mania-1844']!;
// The edge towns off each map grow by their own censuses.
for (const [id, rows] of Object.entries(EDGE_CENSUS)) CENSUS[id] = { ...(CENSUS[id] ?? {}), ...rows };
