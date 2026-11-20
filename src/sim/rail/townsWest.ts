// Places on the map of the West that are not stations in the game. Points
// are [longitude, latitude].

type Pt = [number, number];

/** Drawn for the look of the map, never built to. */
export const WEST_PLACES: { name: string; at: Pt }[] = [
  { name: 'Indianapolis', at: [-86.16, 39.77] }, { name: 'Memphis', at: [-90.05, 35.15] }, { name: 'Little Rock', at: [-92.29, 34.75] },
  { name: 'Fort Smith', at: [-94.4, 35.39] }, { name: 'Tucson', at: [-110.97, 32.22] }, { name: 'Fort Benton', at: [-110.67, 47.82] },
  { name: 'Victoria', at: [-123.37, 48.43] }, { name: 'Fort Laramie', at: [-104.56, 42.21] }, { name: 'Fort Union', at: [-104.0, 47.98] },
];

/** Villages and small towns, shown when zoomed well in. Track is drawn through those on its way. */
export const WEST_VILLAGES: { name: string; at: Pt }[] = [
  // Illinois and Wisconsin
  { name: 'Aurora', at: [-88.32, 41.76] }, { name: 'Elgin', at: [-88.28, 42.04] }, { name: 'Rockford', at: [-89.09, 42.27] },
  { name: 'Belvidere', at: [-88.84, 42.26] }, { name: 'Dixon', at: [-89.48, 41.84] }, { name: 'Sterling', at: [-89.7, 41.79] },
  { name: 'Mendota', at: [-89.12, 41.55] }, { name: 'Princeton', at: [-89.46, 41.37] }, { name: 'Kewanee', at: [-89.92, 41.25] },
  { name: 'Joliet', at: [-88.08, 41.53] }, { name: 'Ottawa', at: [-88.84, 41.35] }, { name: 'La Salle', at: [-89.09, 41.33] },
  { name: 'Bloomington', at: [-88.99, 40.48] }, { name: 'Springfield', at: [-89.65, 39.8] }, { name: 'Peoria', at: [-89.59, 40.69] },
  { name: 'Monmouth', at: [-90.65, 40.91] }, { name: 'Macomb', at: [-90.67, 40.46] }, { name: 'Jacksonville', at: [-90.23, 39.73] },
  { name: 'Alton', at: [-90.18, 38.89] }, { name: 'Moline', at: [-90.52, 41.51] }, { name: 'Galena', at: [-90.43, 42.42] },
  { name: 'Janesville', at: [-89.02, 42.68] }, { name: 'Beloit', at: [-89.03, 42.51] }, { name: 'Watertown', at: [-88.73, 43.19] },
  { name: 'Portage', at: [-89.46, 43.54] }, { name: 'Waukesha', at: [-88.23, 43.01] }, { name: 'Kenosha', at: [-87.82, 42.58] },
  { name: 'Racine', at: [-87.78, 42.73] }, { name: 'Sparta', at: [-90.81, 43.94] }, { name: 'Mauston', at: [-90.08, 43.8] },
  { name: 'Boscobel', at: [-90.7, 43.13] }, { name: 'Mineral Point', at: [-90.18, 42.86] },
  // Iowa
  { name: 'Muscatine', at: [-91.04, 41.42] }, { name: 'Mount Pleasant', at: [-91.55, 40.96] }, { name: 'Fairfield', at: [-91.96, 41.01] },
  { name: 'Albia', at: [-92.81, 41.03] }, { name: 'Osceola', at: [-93.77, 41.03] }, { name: 'Creston', at: [-94.36, 41.06] },
  { name: 'Keokuk', at: [-91.39, 40.4] }, { name: 'Fort Madison', at: [-91.31, 40.63] }, { name: 'Marengo', at: [-92.07, 41.8] },
  { name: 'Grinnell', at: [-92.72, 41.74] }, { name: 'Kellogg', at: [-92.91, 41.72] }, { name: 'Atlantic', at: [-95.01, 41.4] },
  { name: 'Avoca', at: [-95.34, 41.48] }, { name: 'Tama', at: [-92.58, 41.97] }, { name: 'Ames', at: [-93.62, 42.03] },
  { name: 'Nevada', at: [-93.45, 42.02] }, { name: 'Jefferson', at: [-94.38, 42.02] }, { name: 'Carroll', at: [-94.87, 42.07] },
  { name: 'Missouri Valley', at: [-95.89, 41.56] }, { name: 'Waterloo', at: [-92.34, 42.49] }, { name: 'Iowa Falls', at: [-93.26, 42.52] },
  { name: 'Webster City', at: [-93.82, 42.47] }, { name: 'Manchester', at: [-91.46, 42.48] }, { name: 'Vinton', at: [-92.02, 42.17] },
  { name: 'De Witt', at: [-90.54, 41.82] }, { name: 'Tipton', at: [-91.13, 41.77] },
  // Missouri
  { name: 'Mexico', at: [-91.88, 39.17] }, { name: 'Moberly', at: [-92.44, 39.42] }, { name: 'Chillicothe', at: [-93.55, 39.8] },
  { name: 'Brookfield', at: [-93.07, 39.78] }, { name: 'Hermann', at: [-91.44, 38.7] }, { name: 'Warrensburg', at: [-93.74, 38.76] },
  { name: 'Otterville', at: [-92.99, 38.7] }, { name: 'Boonville', at: [-92.74, 38.97] }, { name: 'Lexington', at: [-93.88, 39.18] },
  { name: 'Independence', at: [-94.42, 39.09] }, { name: 'Pacific', at: [-90.74, 38.48] }, { name: 'Pleasant Hill', at: [-94.27, 38.79] },
  { name: 'Plattsburg', at: [-94.45, 39.57] }, { name: 'Liberty', at: [-94.42, 39.25] },
  // Kansas
  { name: 'Wyandotte', at: [-94.63, 39.12] }, { name: 'Olathe', at: [-94.82, 38.88] }, { name: 'Baldwin', at: [-95.19, 38.78] },
  { name: 'Manhattan', at: [-96.57, 39.18] }, { name: 'Wamego', at: [-96.3, 39.2] }, { name: 'Council Grove', at: [-96.49, 38.66] },
  { name: 'Ellsworth', at: [-98.23, 38.73] }, { name: 'Russell', at: [-98.86, 38.9] }, { name: 'Wallace', at: [-101.59, 38.91] },
  { name: 'Great Bend', at: [-98.76, 38.36] }, { name: 'Hutchinson', at: [-97.93, 38.06] }, { name: 'Florence', at: [-96.93, 38.24] },
  { name: 'Larned', at: [-99.1, 38.18] }, { name: 'Holton', at: [-95.74, 39.47] }, { name: 'Seneca', at: [-96.06, 39.83] },
  { name: 'Burlingame', at: [-95.84, 38.75] },
  // Nebraska and Dakota
  { name: 'Fremont', at: [-96.5, 41.43] }, { name: 'Grand Island', at: [-98.34, 40.92] }, { name: 'Nebraska City', at: [-95.86, 40.68] },
  { name: 'Beatrice', at: [-96.75, 40.27] }, { name: 'Brownville', at: [-95.66, 40.4] }, { name: 'Plum Creek', at: [-99.75, 40.78] },
  { name: 'Sidney', at: [-102.98, 41.14] }, { name: 'Ogallala', at: [-101.72, 41.13] }, { name: 'Ashland', at: [-96.37, 41.04] },
  { name: 'Seward', at: [-97.1, 40.91] }, { name: 'York', at: [-97.59, 40.87] }, { name: 'Kenesaw', at: [-98.66, 40.62] },
  { name: 'Vermillion', at: [-96.93, 42.78] }, { name: 'Sioux Falls', at: [-96.73, 43.54] }, { name: 'Jamestown', at: [-98.71, 46.91] },
  { name: 'Valley City', at: [-98.0, 46.92] }, { name: 'Mandan', at: [-100.89, 46.83] }, { name: 'Grand Forks', at: [-97.03, 47.92] },
  { name: 'Dickinson', at: [-102.79, 46.88] }, { name: 'Glendive', at: [-104.71, 47.11] },
  // Minnesota
  { name: 'Winona', at: [-91.64, 44.05] }, { name: 'Red Wing', at: [-92.53, 44.56] }, { name: 'Hastings', at: [-92.85, 44.74] },
  { name: 'Rochester', at: [-92.46, 44.02] }, { name: 'Owatonna', at: [-93.23, 44.08] }, { name: 'Faribault', at: [-93.27, 44.29] },
  { name: 'Northfield', at: [-93.16, 44.46] }, { name: 'Mankato', at: [-94.0, 44.16] }, { name: 'St. Cloud', at: [-94.16, 45.56] },
  { name: 'Stillwater', at: [-92.81, 45.06] }, { name: 'Austin', at: [-92.97, 43.67] }, { name: 'Albert Lea', at: [-93.37, 43.65] },
  { name: 'Brainerd', at: [-94.2, 46.36] }, { name: 'Moorhead', at: [-96.77, 46.87] }, { name: 'Detroit Lakes', at: [-95.85, 46.82] },
  { name: 'Hinckley', at: [-92.94, 46.01] },
  // Colorado and Wyoming
  { name: 'Greeley', at: [-104.71, 40.42] }, { name: 'Boulder', at: [-105.27, 40.01] }, { name: 'Golden', at: [-105.22, 39.76] },
  { name: 'Colorado Springs', at: [-104.82, 38.83] }, { name: 'Canon City', at: [-105.24, 38.44] }, { name: 'Las Animas', at: [-103.22, 38.07] },
  { name: 'La Junta', at: [-103.54, 37.98] }, { name: 'Fort Collins', at: [-105.08, 40.59] }, { name: 'Central City', at: [-105.51, 39.8] },
  { name: 'Medicine Bow', at: [-106.2, 41.9] }, { name: 'Evanston', at: [-110.96, 41.27] }, { name: 'Fort Bridger', at: [-110.38, 41.32] },
  { name: 'Rock Springs', at: [-109.2, 41.59] }, { name: 'Carbon', at: [-106.37, 41.86] }, { name: 'Sherman', at: [-105.39, 41.12] },
  // Utah and Nevada
  { name: 'Corinne', at: [-112.11, 41.55] }, { name: 'Provo', at: [-111.66, 40.23] }, { name: 'Kelton', at: [-113.11, 41.75] },
  { name: 'Echo', at: [-111.44, 41.0] }, { name: 'Wells', at: [-114.96, 41.11] }, { name: 'Battle Mountain', at: [-116.93, 40.64] },
  { name: 'Carlin', at: [-116.1, 40.71] }, { name: 'Wadsworth', at: [-119.29, 39.63] }, { name: 'Lovelock', at: [-118.47, 40.18] },
  { name: 'Carson City', at: [-119.77, 39.16] }, { name: 'Toano', at: [-114.33, 41.15] },
  // California
  { name: 'Auburn', at: [-121.08, 38.9] }, { name: 'Roseville', at: [-121.29, 38.75] }, { name: 'Davis', at: [-121.74, 38.54] },
  { name: 'Benicia', at: [-122.16, 38.05] }, { name: 'Vallejo', at: [-122.26, 38.1] }, { name: 'Lathrop', at: [-121.28, 37.82] },
  { name: 'Livermore', at: [-121.77, 37.68] }, { name: 'Niles', at: [-121.98, 37.58] }, { name: 'Modesto', at: [-120.99, 37.64] },
  { name: 'Merced', at: [-120.48, 37.3] }, { name: 'Fresno', at: [-119.79, 36.74] }, { name: 'Visalia', at: [-119.29, 36.33] },
  { name: 'Bakersfield', at: [-119.02, 35.37] }, { name: 'Tehachapi', at: [-118.45, 35.13] }, { name: 'Mojave', at: [-118.17, 35.05] },
  { name: 'Chico', at: [-121.84, 39.73] }, { name: 'Red Bluff', at: [-122.24, 40.18] }, { name: 'Napa', at: [-122.29, 38.3] },
  { name: 'Santa Rosa', at: [-122.71, 38.44] }, { name: 'Petaluma', at: [-122.64, 38.23] }, { name: 'Gilroy', at: [-121.57, 37.0] },
  { name: 'Santa Cruz', at: [-122.03, 36.97] }, { name: 'Salinas', at: [-121.66, 36.68] }, { name: 'Monterey', at: [-121.89, 36.6] },
  { name: 'Santa Barbara', at: [-119.7, 34.42] }, { name: 'Anaheim', at: [-117.91, 33.84] }, { name: 'Riverside', at: [-117.4, 33.95] },
  { name: 'Colton', at: [-117.31, 34.07] }, { name: 'Placerville', at: [-120.8, 38.73] }, { name: 'Grass Valley', at: [-121.06, 39.22] },
  { name: 'San Mateo', at: [-122.33, 37.56] }, { name: 'Redwood City', at: [-122.23, 37.49] },
  // Oregon, Washington, Idaho and Montana
  { name: 'Salem', at: [-123.03, 44.94] }, { name: 'Albany', at: [-123.1, 44.64] }, { name: 'Eugene', at: [-123.09, 44.05] },
  { name: 'Roseburg', at: [-123.34, 43.22] }, { name: 'Oregon City', at: [-122.61, 45.36] }, { name: 'Umatilla', at: [-119.34, 45.92] },
  { name: 'Pendleton', at: [-118.79, 45.67] }, { name: 'Astoria', at: [-123.83, 46.19] }, { name: 'Baker City', at: [-117.83, 44.77] },
  { name: 'Olympia', at: [-122.9, 47.04] }, { name: 'Kalama', at: [-122.84, 46.01] }, { name: 'Vancouver', at: [-122.66, 45.64] },
  { name: 'Ainsworth', at: [-119.03, 46.24] }, { name: 'Ritzville', at: [-118.38, 47.13] }, { name: 'Cheney', at: [-117.58, 47.49] },
  { name: 'Lewiston', at: [-117.02, 46.42] }, { name: 'Idaho City', at: [-115.83, 43.83] }, { name: 'Bozeman', at: [-111.04, 45.68] },
  { name: 'Deer Lodge', at: [-112.73, 46.4] }, { name: 'Butte', at: [-112.53, 46.0] }, { name: 'Townsend', at: [-111.52, 46.32] },
  // New Mexico and Arizona
  { name: 'Las Vegas', at: [-105.22, 35.59] }, { name: 'Raton', at: [-104.44, 36.9] }, { name: 'Bernalillo', at: [-106.55, 35.3] },
  { name: 'Socorro', at: [-106.89, 34.06] }, { name: 'Laguna', at: [-107.38, 35.04] }, { name: 'Zuni', at: [-108.85, 35.07] },
  { name: 'Wickenburg', at: [-112.73, 33.97] }, { name: 'Ehrenberg', at: [-114.53, 33.6] },
];
