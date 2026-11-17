// Places on the map of Britain that are not stations in the game. Points are
// [longitude, latitude].

type Pt = [number, number];

/** Drawn for the look of the map, never built to: the far shores. */
export const BRITISH_PLACES: { name: string; at: Pt }[] = [
  { name: 'Calais', at: [1.85, 50.95] }, { name: 'Boulogne', at: [1.61, 50.73] },
  { name: 'Douglas', at: [-4.48, 54.15] }, { name: 'Newport, I.W.', at: [-1.29, 50.7] },
];

/** Market towns and villages, shown when zoomed well in. Track is drawn through those on its way. */
export const BRITISH_VILLAGES: { name: string; at: Pt }[] = [
  // The South and the West
  { name: 'Maidenhead', at: [-0.72, 51.52] }, { name: 'Slough', at: [-0.59, 51.51] }, { name: 'Windsor', at: [-0.6, 51.48] },
  { name: 'Guildford', at: [-0.57, 51.24] }, { name: 'Woking', at: [-0.56, 51.32] }, { name: 'Farnborough', at: [-0.75, 51.29] },
  { name: 'Andover', at: [-1.48, 51.21] }, { name: 'Newbury', at: [-1.32, 51.4] }, { name: 'Didcot', at: [-1.24, 51.61] },
  { name: 'Abingdon', at: [-1.28, 51.67] }, { name: 'Chippenham', at: [-2.12, 51.46] }, { name: 'Trowbridge', at: [-2.21, 51.32] },
  { name: 'Frome', at: [-2.32, 51.23] }, { name: 'Wells', at: [-2.65, 51.21] }, { name: 'Bridgwater', at: [-3.0, 51.13] },
  { name: 'Tiverton', at: [-3.49, 50.9] }, { name: 'Newton Abbot', at: [-3.61, 50.53] }, { name: 'Totnes', at: [-3.69, 50.43] },
  { name: 'Truro', at: [-5.05, 50.26] }, { name: 'Penzance', at: [-5.54, 50.12] }, { name: 'Falmouth', at: [-5.07, 50.15] },
  { name: 'Bodmin', at: [-4.72, 50.47] }, { name: 'Barnstaple', at: [-4.06, 51.08] }, { name: 'Yeovil', at: [-2.63, 50.94] },
  { name: 'Weymouth', at: [-2.45, 50.61] }, { name: 'Poole', at: [-1.98, 50.72] }, { name: 'Chichester', at: [-0.78, 50.84] },
  { name: 'Lewes', at: [0.01, 50.87] }, { name: 'Horsham', at: [-0.33, 51.06] }, { name: 'Croydon', at: [-0.1, 51.37] },
  { name: 'Maidstone', at: [0.52, 51.27] }, { name: 'Rochester', at: [0.5, 51.39] }, { name: 'Gravesend', at: [0.37, 51.44] },
  { name: 'Margate', at: [1.39, 51.39] }, { name: 'Ramsgate', at: [1.42, 51.33] }, { name: 'Deal', at: [1.4, 51.22] },
  { name: 'Tunbridge Wells', at: [0.26, 51.13] },
  // The East and the Midlands
  { name: 'Hertford', at: [-0.08, 51.8] }, { name: 'Watford', at: [-0.4, 51.66] }, { name: 'St. Albans', at: [-0.34, 51.75] },
  { name: 'Luton', at: [-0.42, 51.88] }, { name: 'Bedford', at: [-0.47, 52.13] }, { name: 'Tring', at: [-0.66, 51.79] },
  { name: 'Wolverton', at: [-0.81, 52.06] }, { name: 'Bletchley', at: [-0.73, 51.99] }, { name: 'Ely', at: [0.26, 52.4] },
  { name: 'King\'s Lynn', at: [0.4, 52.75] }, { name: 'Thetford', at: [0.75, 52.41] }, { name: 'Bury St. Edmunds', at: [0.71, 52.25] },
  { name: 'Lowestoft', at: [1.75, 52.48] }, { name: 'Harwich', at: [1.28, 51.94] }, { name: 'Braintree', at: [0.55, 51.88] },
  { name: 'Huntingdon', at: [-0.18, 52.33] }, { name: 'Stamford', at: [-0.48, 52.65] }, { name: 'Grantham', at: [-0.64, 52.91] },
  { name: 'Newark', at: [-0.81, 53.08] }, { name: 'Retford', at: [-0.94, 53.32] }, { name: 'Doncaster', at: [-1.13, 53.52] },
  { name: 'Gainsborough', at: [-0.77, 53.4] }, { name: 'Boston', at: [-0.03, 52.98] }, { name: 'Spalding', at: [-0.15, 52.79] },
  { name: 'Louth', at: [0.0, 53.37] }, { name: 'Grimsby', at: [-0.08, 53.57] }, { name: 'Goole', at: [-0.88, 53.7] },
  { name: 'Lichfield', at: [-1.83, 52.68] }, { name: 'Tamworth', at: [-1.69, 52.63] }, { name: 'Burton', at: [-1.64, 52.8] },
  { name: 'Walsall', at: [-1.98, 52.59] }, { name: 'Dudley', at: [-2.08, 52.51] }, { name: 'Kidderminster', at: [-2.25, 52.39] },
  { name: 'Bromsgrove', at: [-2.06, 52.33] }, { name: 'Leamington', at: [-1.53, 52.29] }, { name: 'Warwick', at: [-1.59, 52.28] },
  { name: 'Banbury', at: [-1.34, 52.06] }, { name: 'Daventry', at: [-1.16, 52.26] }, { name: 'Kettering', at: [-0.73, 52.4] },
  { name: 'Wellingborough', at: [-0.69, 52.3] }, { name: 'Market Harborough', at: [-0.92, 52.48] }, { name: 'Loughborough', at: [-1.2, 52.77] },
  { name: 'Mansfield', at: [-1.2, 53.14] }, { name: 'Hereford', at: [-2.72, 52.06] }, { name: 'Ludlow', at: [-2.72, 52.37] },
  { name: 'Leominster', at: [-2.74, 52.23] }, { name: 'Monmouth', at: [-2.71, 51.81] }, { name: 'Stroud', at: [-2.22, 51.74] },
  { name: 'Tewkesbury', at: [-2.16, 51.99] }, { name: 'Evesham', at: [-1.95, 52.09] },
  // The North
  { name: 'Beverley', at: [-0.43, 53.84] }, { name: 'Bridlington', at: [-0.19, 54.08] }, { name: 'Malton', at: [-0.8, 54.13] },
  { name: 'Whitby', at: [-0.61, 54.49] }, { name: 'Thirsk', at: [-1.34, 54.23] }, { name: 'Northallerton', at: [-1.43, 54.34] },
  { name: 'Ripon', at: [-1.52, 54.14] }, { name: 'Harrogate', at: [-1.54, 53.99] }, { name: 'Tadcaster', at: [-1.26, 53.88] },
  { name: 'Pontefract', at: [-1.31, 53.69] }, { name: 'Barnsley', at: [-1.48, 53.55] }, { name: 'Rotherham', at: [-1.36, 53.43] },
  { name: 'Dewsbury', at: [-1.63, 53.69] }, { name: 'Keighley', at: [-1.91, 53.87] }, { name: 'Skipton', at: [-2.02, 53.96] },
  { name: 'Burnley', at: [-2.24, 53.79] }, { name: 'Blackburn', at: [-2.48, 53.75] }, { name: 'Bolton', at: [-2.43, 53.58] },
  { name: 'Bury', at: [-2.3, 53.59] }, { name: 'Oldham', at: [-2.11, 53.54] }, { name: 'Warrington', at: [-2.59, 53.39] },
  { name: 'St. Helens', at: [-2.73, 53.45] }, { name: 'Runcorn', at: [-2.73, 53.34] }, { name: 'Macclesfield', at: [-2.13, 53.26] },
  { name: 'Congleton', at: [-2.21, 53.16] }, { name: 'Nantwich', at: [-2.52, 53.07] }, { name: 'Whitchurch', at: [-2.68, 52.97] },
  { name: 'Ulverston', at: [-3.09, 54.19] }, { name: 'Whitehaven', at: [-3.59, 54.55] }, { name: 'Workington', at: [-3.55, 54.64] },
  { name: 'Maryport', at: [-3.5, 54.71] }, { name: 'Penrith', at: [-2.75, 54.66] }, { name: 'Keswick', at: [-3.13, 54.6] },
  { name: 'Appleby', at: [-2.49, 54.58] }, { name: 'Barnard Castle', at: [-1.92, 54.54] }, { name: 'Hartlepool', at: [-1.21, 54.69] },
  { name: 'South Shields', at: [-1.43, 55.0] }, { name: 'Gateshead', at: [-1.6, 54.95] }, { name: 'Morpeth', at: [-1.69, 55.17] },
  { name: 'Alnwick', at: [-1.71, 55.41] },
  // Scotland
  { name: 'Hawick', at: [-2.79, 55.42] }, { name: 'Kelso', at: [-2.43, 55.6] }, { name: 'Galashiels', at: [-2.81, 55.62] },
  { name: 'Peebles', at: [-3.19, 55.65] }, { name: 'Lanark', at: [-3.78, 55.67] }, { name: 'Hamilton', at: [-4.04, 55.78] },
  { name: 'Kilmarnock', at: [-4.5, 55.61] }, { name: 'Irvine', at: [-4.67, 55.61] }, { name: 'Dumbarton', at: [-4.57, 55.94] },
  { name: 'Linlithgow', at: [-3.6, 55.98] }, { name: 'Dalkeith', at: [-3.07, 55.89] }, { name: 'Haddington', at: [-2.78, 55.96] },
  { name: 'Dunbar', at: [-2.52, 56.0] }, { name: 'Kirkcaldy', at: [-3.16, 56.11] }, { name: 'Dunfermline', at: [-3.46, 56.07] },
  { name: 'Cupar', at: [-3.01, 56.32] }, { name: 'St. Andrews', at: [-2.8, 56.34] }, { name: 'Arbroath', at: [-2.58, 56.56] },
  { name: 'Forfar', at: [-2.89, 56.64] }, { name: 'Crieff', at: [-3.84, 56.37] }, { name: 'Callander', at: [-4.22, 56.24] },
  { name: 'Annan', at: [-3.26, 54.99] }, { name: 'Kirkcudbright', at: [-4.05, 54.84] }, { name: 'Stranraer', at: [-5.03, 54.9] },
  { name: 'Girvan', at: [-4.86, 55.24] }, { name: 'Lockerbie', at: [-3.35, 55.12] }, { name: 'Moffat', at: [-3.44, 55.33] },
  { name: 'Gretna', at: [-3.07, 55.0] },
  // Wales
  { name: 'Wrexham', at: [-2.99, 53.05] }, { name: 'Llangollen', at: [-3.17, 52.97] }, { name: 'Welshpool', at: [-3.15, 52.66] },
  { name: 'Newtown', at: [-3.32, 52.51] }, { name: 'Aberystwyth', at: [-4.08, 52.41] }, { name: 'Carmarthen', at: [-4.31, 51.86] },
  { name: 'Llanelly', at: [-4.16, 51.68] }, { name: 'Neath', at: [-3.8, 51.66] }, { name: 'Bridgend', at: [-3.58, 51.5] },
  { name: 'Newport', at: [-3.0, 51.59] }, { name: 'Abergavenny', at: [-3.02, 51.82] }, { name: 'Brecon', at: [-3.39, 51.95] },
  { name: 'Pontypridd', at: [-3.34, 51.6] }, { name: 'Haverfordwest', at: [-4.97, 51.8] }, { name: 'Pembroke', at: [-4.92, 51.67] },
  { name: 'Tenby', at: [-4.7, 51.67] }, { name: 'Caernarvon', at: [-4.27, 53.14] }, { name: 'Conway', at: [-3.83, 53.28] },
  { name: 'Denbigh', at: [-3.42, 53.18] }, { name: 'Holywell', at: [-3.22, 53.27] }, { name: 'Dolgelley', at: [-3.88, 52.74] },
  { name: 'Cardigan', at: [-4.66, 52.08] }, { name: 'Llandovery', at: [-3.8, 52.0] }, { name: 'Mold', at: [-3.14, 53.17] },
];
