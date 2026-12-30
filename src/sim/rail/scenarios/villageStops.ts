import type { ScenarioStops } from '../villageStops';

// The villages the roads of each map already stop at when a game opens, by road and stretch (from>to),
// with the line bent through them. Written by passedVillages.test.ts from the map: do not edit by hand.
export const VILLAGE_STOPS: Record<string, ScenarioStops> = {
  'trunk-lines-1865': {
    'hudson-river': {
      'new-york>poughkeepsie': { stops: ['Peekskill'], via: [[-73.93,41],[-73.92,41.29],[-73.95,41.55]] },
      'poughkeepsie>albany': { stops: ['Hudson'], via: [[-73.79,42.25],[-73.74,42.5]] },
    },
    'harlem': {
      'new-york>albany': { stops: ['White Plains','Mount Kisco','Brewster','Pawling','Dover Plains','Millerton'], via: [[-73.76,41.03],[-73.71,41.2],[-73.62,41.4],[-73.6,41.56],[-73.58,41.74],[-73.51,41.95],[-73.6,42.36]] },
    },
    'ny-central': {
      'schenectady>utica': { stops: ['Amsterdam','Little Falls','Herkimer'], via: [[-74.19,42.94],[-74.86,43.04],[-74.99,43.03]] },
      'utica>syracuse': { stops: ['Rome','Oneida','Canastota'], via: [[-75.46,43.21],[-75.65,43.09],[-75.75,43.08]] },
      'syracuse>rochester': { stops: ['Lyons','Palmyra'], via: [[-76.99,43.06],[-77.23,43.06]] },
      'rochester>buffalo': { stops: ['Batavia'], via: [[-78.19,43]] },
    },
    'erie': {
      'new-york>binghamton': { stops: ['Paterson','Goshen','Port Jervis','Hancock','Deposit','Susquehanna'], via: [[-74.17,40.92],[-74.15,41.12],[-74.32,41.4],[-74.42,41.45],[-74.69,41.38],[-75.06,41.61],[-75.28,41.95],[-75.43,42.06],[-75.6,41.94]] },
      'binghamton>elmira': { stops: ['Owego','Waverly'], via: [[-76.26,42.1],[-76.53,42.01]] },
      'elmira>hornellsville': { stops: ['Corning'], via: [[-77.05,42.14],[-77.3,42.1]] },
      'hornellsville>buffalo': { stops: ['Attica'], via: [[-78.04,42.56],[-78.28,42.86]] },
      'hornellsville>dunkirk': { stops: ['Wellsville','Olean','Salamanca'], via: [[-77.95,42.12],[-78.43,42.08],[-78.72,42.16],[-79.1,42.36]] },
    },
    'buffalo-state-line': {
      'buffalo>dunkirk': { stops: ['Angola'], via: [[-79.03,42.73],[-79.03,42.64],[-79.17,42.55]] },
      'dunkirk>erie': { stops: ['Westfield'], via: [[-79.58,42.32],[-79.83,42.22]] },
    },
    'cpa': {
      'erie>cleveland': { stops: ['Girard','Ashtabula','Painesville'], via: [[-80.32,42],[-80.79,41.87],[-81.25,41.72]] },
    },
    'cleveland-toledo': {
      'cleveland>sandusky': { stops: ['Elyria'], via: [[-82.11,41.37],[-82.55,41.39]] },
    },
    'michigan-southern': {
      'toledo>south-bend': { stops: ['Adrian','Hillsdale','Coldwater','Sturgis','Elkhart'], via: [[-84.04,41.9],[-84.63,41.92],[-85,41.94],[-85.42,41.8],[-85.64,41.8],[-85.98,41.68]] },
      'south-bend>chicago': { stops: ['La Porte'], via: [[-86.72,41.61],[-87.3,41.6]] },
      'toledo>detroit': { stops: ['Monroe'], via: [[-83.4,41.92]] },
    },
    'michigan-central': {
      'jackson>kalamazoo': { stops: ['Marshall','Battle Creek'], via: [[-84.96,42.27],[-85.18,42.32]] },
      'kalamazoo>michigan-city': { stops: ['Dowagiac','Niles'], via: [[-86.11,41.98],[-86.25,41.83]] },
    },
    'great-western-canada': {
      'brantford>london-on': { stops: ['Woodstock','Ingersoll'], via: [[-80.26,43.14],[-80.75,43.13],[-80.88,43.04]] },
      'london-on>detroit': { stops: ['Chatham'], via: [[-81.7,42.75],[-82.18,42.4],[-83,42.31]] },
      'hamilton>toronto': { stops: ['Oakville'], via: [[-79.67,43.45]] },
    },
    'pennsylvania': {
      'philadelphia>lancaster': { stops: ['Coatesville'], via: [[-75.82,39.98]] },
      'harrisburg>altoona': { stops: ['Mifflin','Lewistown','Huntingdon','Tyrone'], via: [[-77.03,40.4],[-77.4,40.57],[-77.57,40.6],[-78.01,40.48],[-78.24,40.67]] },
      'johnstown>pittsburgh': { stops: ['Latrobe','Greensburg'], via: [[-79.38,40.32],[-79.54,40.3]] },
    },
    'fort-wayne': {
      'pittsburgh>mansfield': { stops: ['Beaver','Alliance','Canton','Massillon','Wooster'], via: [[-80.3,40.69],[-81.1,40.92],[-81.38,40.8],[-81.52,40.8],[-81.94,40.8]] },
      'mansfield>lima': { stops: ['Crestline','Bucyrus','Upper Sandusky'], via: [[-82.74,40.79],[-82.98,40.81],[-83.28,40.83]] },
      'lima>fort-wayne': { stops: ['Van Wert'], via: [[-84.58,40.87]] },
      'fort-wayne>chicago': { stops: ['Columbia City','Warsaw','Plymouth','Valparaiso'], via: [[-85.49,41.16],[-85.85,41.24],[-86.31,41.34],[-87.06,41.47],[-87.4,41.6]] },
    },
    'baltimore-ohio': {
      'baltimore>martinsburg': { stops: ['Ellicott City','Harpers Ferry'], via: [[-76.8,39.27],[-77.2,39.34],[-77.54,39.27],[-77.74,39.32]] },
      'cumberland>grafton': { stops: ['Piedmont','Oakland'], via: [[-79.05,39.48],[-79.2,39.45],[-79.41,39.41],[-79.65,39.4]] },
      'grafton>wheeling': { stops: ['Fairmont'], via: [[-80.14,39.48],[-80.15,39.6],[-80.5,39.85]] },
      'grafton>parkersburg': { stops: ['Clarksburg'], via: [[-80.34,39.28],[-80.9,39.25]] },
      'baltimore>alexandria': { stops: ['Laurel'], via: [[-76.72,39.22],[-76.85,39.1]] },
    },
    'central-ohio': {
      'wheeling>zanesville': { stops: ['Cambridge'], via: [[-80.75,40.02],[-81.59,40.03]] },
      'zanesville>columbus': { stops: ['Newark'], via: [[-82.4,40.06]] },
    },
    'northern-central': {
      'baltimore>harrisburg': { stops: ['York'], via: [[-76.64,39.6],[-76.73,39.96]] },
      'harrisburg>williamsport': { stops: ['Sunbury','Milton'], via: [[-76.79,40.86],[-76.85,41.01]] },
    },
    'camden-amboy': {
      'trenton>new-york': { stops: ['Princeton','New Brunswick'], via: [[-74.66,40.35],[-74.45,40.49],[-74.17,40.73]] },
    },
    'pwb': {
      'wilmington>baltimore': { stops: ['Elkton','Havre de Grace'], via: [[-75.83,39.61],[-76.09,39.55]] },
    },
    'cleveland-pittsburgh': {
      'cleveland>pittsburgh': { stops: ['Ravenna','Alliance','Beaver'], via: [[-81.44,41.24],[-81.24,41.16],[-81.1,40.92],[-80.65,40.6],[-80.3,40.69]] },
    },
    'ccc': {
      'cleveland>columbus': { stops: ['Wellington','Crestline','Galion','Delaware'], via: [[-82.22,41.17],[-82.66,40.88],[-82.74,40.79],[-82.79,40.73],[-83.07,40.3]] },
    },
    'little-miami': {
      'columbus>cincinnati': { stops: ['Xenia'], via: [[-83.45,39.89],[-83.93,39.68],[-84.13,39.35],[-84.26,39.27]] },
    },
    'columbus-indianapolis': {
      'columbus>richmond-in': { stops: ['Urbana','Piqua'], via: [[-83.75,40.11],[-84.24,40.14],[-84.43,40.13]] },
    },
    'indianapolis-cincinnati': {
      'cincinnati>indianapolis': { stops: ['Lawrenceburg','Shelbyville'], via: [[-84.85,39.09],[-85.48,39.34],[-85.78,39.52]] },
    },
    'terre-haute-alton': {
      'indianapolis>terre-haute': { stops: ['Greencastle','Brazil'], via: [[-86.86,39.64],[-87.13,39.52]] },
      'terre-haute>alton': { stops: ['Mattoon','Pana','Litchfield'], via: [[-87.7,39.61],[-88.37,39.48],[-89.08,39.39],[-89.65,39.18]] },
    },
    'ohio-mississippi': {
      'cincinnati>vincennes': { stops: ['Lawrenceburg','North Vernon','Seymour','Mitchell'], via: [[-84.85,39.09],[-85.62,39.01],[-85.89,38.96],[-86.47,38.73]] },
      'vincennes>east-st-louis': { stops: ['Olney'], via: [[-88.09,38.73],[-88.95,38.63],[-89.92,38.6]] },
    },
    'chicago-alton': {
      'bloomington>springfield': { stops: ['Lincoln'], via: [[-89.36,40.15]] },
      'springfield>alton': { stops: ['Carlinville'], via: [[-89.88,39.28]] },
    },
    'boston-worcester': {
      'boston>worcester': { stops: ['Framingham'], via: [[-71.42,42.28]] },
    },
    'western-ma': {
      'worcester>springfield-ma': { stops: ['Palmer'], via: [[-72.33,42.16]] },
    },
    'ny-new-haven': {
      'new-york>bridgeport': { stops: ['Stamford'], via: [[-73.8,40.9],[-73.54,41.05]] },
    },
    'hartford-new-haven': {
      'new-haven>hartford': { stops: ['Meriden'], via: [[-72.81,41.54]] },
    },
    'shore-line': {
      'new-london>providence': { stops: ['Westerly'], via: [[-71.83,41.38],[-71.5,41.6]] },
    },
    'boston-maine': {
      'boston>portland': { stops: ['Lawrence','Haverhill','Dover','Saco'], via: [[-71.16,42.7],[-71.08,42.78],[-70.87,43.2],[-70.44,43.5]] },
    },
    'boston-lowell': {
      'lowell>concord-nh': { stops: ['Nashua','Manchester'], via: [[-71.47,42.77],[-71.46,42.99]] },
    },
    'grand-trunk': {
      'portland>montreal': { stops: ['Island Pond','Sherbrooke','St. Hyacinthe'], via: [[-70.75,44.1],[-71.2,44.4],[-71.88,44.81],[-71.89,45.4],[-72.96,45.63]] },
      'montreal>kingston': { stops: ['Cornwall','Prescott','Brockville'], via: [[-74.73,45.02],[-75.52,44.71],[-75.68,44.59]] },
      'kingston>toronto': { stops: ['Napanee','Belleville','Cobourg','Whitby'], via: [[-76.95,44.25],[-77.38,44.16],[-78.17,43.96],[-78.94,43.88]] },
      'guelph>sarnia': { stops: ['Berlin','Stratford'], via: [[-80.25,43.55],[-80.49,43.45],[-80.98,43.37],[-81.7,43.1]] },
    },
    'virginia-central': {
      'richmond-va>charlottesville': { stops: ['Louisa','Gordonsville'], via: [[-77.8,37.75],[-78,38.03],[-78.19,38.14]] },
      'charlottesville>staunton': { stops: ['Waynesboro'], via: [[-78.89,38.07]] },
    },
    'orange-alexandria': {
      'alexandria>charlottesville': { stops: ['Manassas','Culpeper','Orange','Gordonsville'], via: [[-77.47,38.75],[-78,38.47],[-78.11,38.25],[-78.19,38.14]] },
    },
    'south-side': {
      'petersburg>lynchburg': { stops: ['Farmville'], via: [[-78.39,37.3]] },
    },
    'norfolk-petersburg': {
      'petersburg>norfolk': { stops: ['Suffolk'], via: [[-76.58,36.73]] },
    },
    'jeffersonville': {
      'indianapolis>louisville': { stops: ['Columbus','Seymour'], via: [[-85.92,39.2],[-85.89,38.96],[-85.74,38.3]] },
    },
    'louisville-lexington': {
      'louisville>lexington-ky': { stops: ['Frankfort'], via: [[-84.87,38.2]] },
    },
    'kentucky-central': {
      'cincinnati>lexington-ky': { stops: ['Covington','Falmouth','Cynthiana','Paris'], via: [[-84.5,39],[-84.5,38.86],[-84.33,38.68],[-84.29,38.39],[-84.25,38.21]] },
    },
    'chicago-milwaukee': {
      'chicago>milwaukee': { stops: ['Waukegan','Kenosha','Racine'], via: [[-87.84,42.36],[-87.82,42.58],[-87.78,42.73]] },
    },
    'chicago-north-western': {
      'chicago>madison': { stops: ['Elgin','Janesville'], via: [[-88.28,42.04],[-88.6,42.2],[-89.02,42.68]] },
    },
    'milwaukee-prairie': {
      'milwaukee>madison': { stops: ['Waukesha'], via: [[-88.23,43.01],[-88.72,43.19]] },
    },
    'detroit-milwaukee': {
      'detroit>grand-rapids': { stops: ['Pontiac','Owosso','Ionia'], via: [[-83.29,42.64],[-84.17,43],[-85.07,42.99]] },
    },
  },
  'railway-mania-1844': {
    'london-birmingham': {
      'london>watford': { stops: ['Harrow'], via: [[-0.34,51.58]] },
      'watford>rugby': { stops: ['Berkhamsted','Tring','Leighton Buzzard','Bletchley','Wolverton'], via: [[-0.56,51.76],[-0.66,51.79],[-0.66,51.92],[-0.73,51.99],[-0.81,52.06]] },
    },
    'grand-junction': {
      'crewe>warrington': { stops: ['Northwich'], via: [[-2.52,53.26]] },
    },
    'lancaster-preston': {
      'preston>lancaster': { stops: ['Garstang'], via: [[-2.77,53.9]] },
    },
    'preston-wyre': {
      'preston>fleetwood': { stops: ['Kirkham'], via: [[-2.87,53.78]] },
    },
    'manchester-birmingham': {
      'stockport>crewe': { stops: ['Wilmslow','Sandbach'], via: [[-2.23,53.33],[-2.36,53.14]] },
    },
    'midland': {
      'derby>chesterfield': { stops: ['Belper'], via: [[-1.48,53.02]] },
      'burton>birmingham': { stops: ['Tamworth'], via: [[-1.69,52.63]] },
    },
    'york-north-midland': {
      'york>normanton': { stops: ['Castleford'], via: [[-1.36,53.72]] },
    },
    'hull-selby': {
      'selby>hull': { stops: ['Howden'], via: [[-0.87,53.75]] },
    },
    'great-north-england': {
      'york>darlington': { stops: ['Thirsk','Northallerton'], via: [[-1.34,54.23],[-1.43,54.34]] },
    },
    'newcastle-carlisle': {
      'hexham>carlisle': { stops: ['Haltwhistle','Brampton'], via: [[-2.46,54.97],[-2.73,54.94]] },
    },
    'manchester-leeds': {
      'halifax>dewsbury': { stops: ['Brighouse'], via: [[-1.78,53.7]] },
    },
    'great-western': {
      'london>reading': { stops: ['Slough','Maidenhead'], via: [[-0.59,51.51],[-0.72,51.52]] },
      'reading>swindon': { stops: ['Wantage'], via: [[-1.43,51.59]] },
      'swindon>bath': { stops: ['Chippenham'], via: [[-2.12,51.46]] },
      'reading>oxford': { stops: ['Wallingford','Didcot'], via: [[-1.12,51.6],[-1.24,51.61]] },
    },
    'bristol-exeter': {
      'taunton>exeter': { stops: ['Wellington'], via: [[-3.23,50.98]] },
    },
    'birmingham-gloucester': {
      'birmingham>cheltenham': { stops: ['Bromsgrove'], via: [[-2.06,52.33]] },
    },
    'south-western': {
      'london>basingstoke': { stops: ['Kingston','Woking','Farnborough'], via: [[-0.3,51.41],[-0.56,51.32],[-0.75,51.29]] },
    },
    'london-brighton': {
      'redhill>brighton': { stops: ['Haywards Heath'], via: [[-0.1,51]] },
    },
    'south-eastern': {
      'redhill>tonbridge': { stops: ['Edenbridge'], via: [[0.06,51.2]] },
      'tonbridge>ashford': { stops: ['Staplehurst'], via: [[0.55,51.17]] },
    },
    'eastern-counties': {
      'london>chelmsford': { stops: ['Romford','Brentwood'], via: [[0.18,51.58],[0.3,51.62]] },
      'chelmsford>colchester': { stops: ['Witham'], via: [[0.64,51.8]] },
      'london>stortford': { stops: ['Harlow'], via: [[0.11,51.77]] },
    },
    'taff-vale': {
      'merthyr>cardiff': { stops: ['Pontypridd'], via: [[-3.34,51.6]] },
    },
    'edinburgh-glasgow': {
      'edinburgh>falkirk': { stops: ['Linlithgow'], via: [[-3.6,55.98]] },
    },
    'glasgow-ayr': {
      'paisley>ayr': { stops: ['Dalry','Irvine','Troon'], via: [[-4.72,55.71],[-4.67,55.61],[-4.66,55.54]] },
    },
    'glasgow-greenock': {
      'paisley>greenock': { stops: ['Port Glasgow'], via: [[-4.69,55.93]] },
    },
  },
  'railway-interest-1848': {
    'london-north-western': {
      'london>watford': { stops: ['Harrow'], via: [[-0.34,51.58]] },
      'watford>wolverton': { stops: ['Berkhamsted','Leighton Buzzard'], via: [[-0.56,51.76],[-0.66,51.92]] },
      'rugby>stafford': { stops: ['Nuneaton','Atherstone','Tamworth','Lichfield','Rugeley'], via: [[-1.47,52.52],[-1.55,52.58],[-1.69,52.63],[-1.83,52.68],[-1.94,52.76]] },
      'crewe>warrington': { stops: ['Northwich'], via: [[-2.52,53.26]] },
      'stockport>crewe': { stops: ['Wilmslow','Sandbach'], via: [[-2.23,53.33],[-2.36,53.14]] },
      'wellingborough>peterborough': { stops: ['Oundle'], via: [[-0.47,52.48]] },
      'coventry>leamington': { stops: ['Kenilworth'], via: [[-1.58,52.35]] },
    },
    'lancaster-carlisle': {
      'preston>lancaster': { stops: ['Garstang'], via: [[-2.77,53.9]] },
      'lancaster>kendal': { stops: ['Carnforth'], via: [[-2.77,54.13]] },
      'kendal>penrith': { stops: ['Shap'], via: [[-2.68,54.53]] },
    },
    'lancashire-yorkshire': {
      'halifax>dewsbury': { stops: ['Brighouse'], via: [[-1.78,53.7]] },
      'bolton>preston': { stops: ['Chorley'], via: [[-2.62,53.65]] },
    },
    'preston-wyre': {
      'preston>blackpool': { stops: ['Kirkham'], via: [[-2.87,53.78]] },
    },
    'maryport-carlisle': {
      'maryport>carlisle': { stops: ['Wigton'], via: [[-3.16,54.82]] },
    },
    'midland': {
      'derby>chesterfield': { stops: ['Belper'], via: [[-1.48,53.02]] },
      'burton>birmingham': { stops: ['Tamworth'], via: [[-1.69,52.63]] },
      'bradford>keighley': { stops: ['Bingley'], via: [[-1.84,53.85]] },
      'birmingham>cheltenham': { stops: ['Bromsgrove'], via: [[-2.06,52.33]] },
    },
    'york-newcastle-berwick': {
      'york>darlington': { stops: ['Thirsk','Northallerton'], via: [[-1.34,54.23],[-1.43,54.34]] },
      'newcastle>berwick': { stops: ['Morpeth'], via: [[-1.69,55.17]] },
    },
    'york-north-midland': {
      'york>normanton': { stops: ['Castleford'], via: [[-1.36,53.72]] },
      'york>scarborough': { stops: ['Malton'], via: [[-0.8,54.13]] },
      'york>whitby': { stops: ['Pickering'], via: [[-0.78,54.25]] },
      'beverley>bridlington': { stops: ['Driffield'], via: [[-0.44,54]] },
      'bridlington>scarborough': { stops: ['Filey'], via: [[-0.29,54.21]] },
    },
    'newcastle-carlisle': {
      'hexham>carlisle': { stops: ['Haltwhistle','Brampton'], via: [[-2.46,54.97],[-2.73,54.94]] },
    },
    'manchester-sheffield': {
      'manchester>sheffield': { stops: ['Glossop'], via: [[-1.95,53.44]] },
    },
    'eastern-counties': {
      'london>chelmsford': { stops: ['Romford','Brentwood'], via: [[0.18,51.58],[0.3,51.62]] },
      'chelmsford>colchester': { stops: ['Witham'], via: [[0.64,51.8]] },
      'london>stortford': { stops: ['Harlow'], via: [[0.11,51.77]] },
      'stortford>cambridge': { stops: ['Saffron Walden'], via: [[0.24,52.02]] },
      'ely>peterborough': { stops: ['March'], via: [[0.09,52.55]] },
    },
    'norfolk': {
      'norwich>ely': { stops: ['Wymondham','Attleborough','Thetford','Brandon'], via: [[1.12,52.57],[1.02,52.52],[0.75,52.41],[0.62,52.45]] },
    },
    'eastern-union': {
      'colchester>ipswich': { stops: ['Manningtree'], via: [[1.06,51.94]] },
      'ipswich>bury-st-edmunds': { stops: ['Stowmarket'], via: [[1,52.19]] },
    },
    'east-anglian': {
      'kings-lynn>ely': { stops: ['Downham Market'], via: [[0.38,52.6]] },
    },
    'south-eastern': {
      'redhill>tonbridge': { stops: ['Edenbridge'], via: [[0.06,51.2]] },
      'tonbridge>ashford': { stops: ['Staplehurst'], via: [[0.55,51.17]] },
    },
    'london-brighton': {
      'redhill>brighton': { stops: ['Haywards Heath'], via: [[-0.1,51]] },
      'brighton>chichester': { stops: ['Worthing','Arundel'], via: [[-0.37,50.81],[-0.55,50.85]] },
      'chichester>portsmouth': { stops: ['Havant'], via: [[-0.98,50.85]] },
    },
    'south-western': {
      'london>basingstoke': { stops: ['Farnborough'], via: [[-0.75,51.29]] },
      'southampton>salisbury': { stops: ['Romsey'], via: [[-1.5,50.99]] },
      'southampton>poole': { stops: ['Ringwood','Wimborne'], via: [[-1.79,50.85],[-1.98,50.8]] },
      'london>guildford': { stops: ['Kingston','Woking'], via: [[-0.3,51.41],[-0.56,51.32]] },
    },
    'great-western': {
      'london>maidenhead': { stops: ['Slough'], via: [[-0.59,51.51]] },
      'reading>swindon': { stops: ['Wantage'], via: [[-1.43,51.59]] },
      'swindon>bath': { stops: ['Chippenham'], via: [[-2.12,51.46]] },
      'reading>oxford': { stops: ['Wallingford','Didcot'], via: [[-1.12,51.6],[-1.24,51.61]] },
    },
    'bristol-exeter': {
      'taunton>exeter': { stops: ['Wellington'], via: [[-3.23,50.98]] },
    },
    'south-devon': {
      'exeter>newton-abbot': { stops: ['Dawlish'], via: [[-3.47,50.58]] },
    },
    'caledonian': {
      'carlisle>carstairs': { stops: ['Gretna','Lockerbie','Moffat'], via: [[-3.07,55],[-3.35,55.12],[-3.44,55.33]] },
      'paisley>greenock': { stops: ['Port Glasgow'], via: [[-4.69,55.93]] },
    },
    'glasgow-ayr': {
      'paisley>ayr': { stops: ['Dalry','Irvine','Troon'], via: [[-4.72,55.71],[-4.67,55.61],[-4.66,55.54]] },
    },
    'edinburgh-glasgow': {
      'edinburgh>falkirk': { stops: ['Linlithgow'], via: [[-3.6,55.98]] },
    },
    'north-british': {
      'edinburgh>berwick': { stops: ['Dunbar'], via: [[-2.52,56]] },
    },
  },
  'ny-central-1853': {
    'utica-schenectady': {
      'amsterdam>utica': { stops: ['Fonda','Palatine Bridge','St. Johnsville','Little Falls','Herkimer'], via: [[-74.37,42.95],[-74.58,42.91],[-74.68,43],[-74.86,43.04],[-74.99,43.03]] },
    },
    'syracuse-utica': {
      'rome>syracuse': { stops: ['Oneida','Canastota','Chittenango'], via: [[-75.65,43.09],[-75.75,43.08],[-75.87,43.05]] },
    },
    'rochester-syracuse': {
      'auburn>geneva': { stops: ['Seneca Falls','Waterloo'], via: [[-76.8,42.91],[-76.86,42.9]] },
      'canandaigua>rochester': { stops: ['Victor'], via: [[-77.41,42.98]] },
    },
    'buffalo-rochester': {
      'rochester>batavia': { stops: ['Bergen'], via: [[-77.94,43.08]] },
      'batavia>buffalo': { stops: ['Corfu','Alden','Lancaster'], via: [[-78.4,42.96],[-78.49,42.9],[-78.67,42.9]] },
    },
    'lockport-niagara': {
      'rochester>lockport': { stops: ['Spencerport','Brockport','Holley','Albion','Medina','Middleport'], via: [[-77.8,43.19],[-77.94,43.21],[-78.03,43.23],[-78.19,43.25],[-78.39,43.22],[-78.48,43.21]] },
    },
    'hudson-river': {
      'new-york>peekskill': { stops: ['Yonkers','Tarrytown','Sing Sing'], via: [[-73.9,40.93],[-73.86,41.08],[-73.86,41.16]] },
      'peekskill>poughkeepsie': { stops: ['Cold Spring'], via: [[-73.95,41.42],[-73.96,41.52]] },
      'poughkeepsie>hudson': { stops: ['Tivoli'], via: [[-73.93,41.85],[-73.91,42.06]] },
      'hudson>albany': { stops: ['Stuyvesant','Castleton'], via: [[-73.78,42.39],[-73.75,42.53]] },
    },
    'harlem': {
      'new-york>chatham': { stops: ['White Plains','Mount Kisco','Brewster','Pawling','Dover Plains','Millerton'], via: [[-73.88,40.85],[-73.76,41.03],[-73.71,41.2],[-73.62,41.4],[-73.6,41.56],[-73.58,41.74],[-73.51,41.95]] },
    },
    'rensselaer-saratoga': {
      'troy>saratoga': { stops: ['Mechanicville','Ballston Spa'], via: [[-73.69,42.9],[-73.85,43]] },
    },
    'saratoga-schenectady': {
      'schenectady>saratoga': { stops: ['Ballston Spa'], via: [[-73.85,43]] },
    },
    'watertown-rome': {
      'rome>watertown': { stops: ['Camden','Pulaski','Adams'], via: [[-75.75,43.34],[-76.13,43.57],[-76.02,43.81]] },
    },
    'oswego-syracuse': {
      'syracuse>oswego': { stops: ['Baldwinsville','Fulton'], via: [[-76.33,43.16],[-76.42,43.32]] },
    },
    'buffalo-niagara': {
      'buffalo>niagara-falls': { stops: ['Tonawanda'], via: [[-78.88,43.02]] },
    },
    'buffalo-state-line': {
      'buffalo>dunkirk': { stops: ['Angola','Silver Creek'], via: [[-79.03,42.64],[-79.17,42.54]] },
    },
    'erie-northeast': {
      'dunkirk>erie': { stops: ['Westfield','North East'], via: [[-79.58,42.32],[-79.83,42.22]] },
    },
    'cpa': {
      'erie>ashtabula': { stops: ['Girard'], via: [[-80.32,42]] },
      'ashtabula>painesville': { stops: ['Madison'], via: [[-81.05,41.77]] },
      'painesville>cleveland': { stops: ['Willoughby'], via: [[-81.41,41.64]] },
    },
    'erie': {
      'new-york>newburgh': { stops: ['Suffern','Monroe'], via: [[-74.06,40.93],[-74.15,41.11],[-74.19,41.33]] },
      'newburgh>port-jervis': { stops: ['Goshen','Otisville'], via: [[-74.32,41.4],[-74.53,41.47]] },
      'port-jervis>binghamton': { stops: ['Narrowsburg','Callicoon','Hancock','Deposit','Susquehanna','Great Bend'], via: [[-75.06,41.61],[-75.06,41.77],[-75.28,41.95],[-75.43,42.06],[-75.6,41.94],[-75.74,41.97]] },
      'owego>elmira': { stops: ['Barton','Waverly'], via: [[-76.45,42.03],[-76.53,42.01]] },
      'corning>hornellsville': { stops: ['Addison'], via: [[-77.23,42.1],[-77.45,42.2]] },
      'hornellsville>dunkirk': { stops: ['Andover','Wellsville','Cuba','Olean','Salamanca','Cattaraugus'], via: [[-77.8,42.16],[-77.95,42.12],[-78.28,42.22],[-78.43,42.08],[-78.72,42.16],[-78.87,42.33],[-79.18,42.47]] },
    },
    'buffalo-nyc': {
      'hornellsville>attica': { stops: ['Canaseraga','Portageville','Warsaw'], via: [[-77.78,42.46],[-78.04,42.57],[-78.13,42.74]] },
    },
    'western': {
      'worcester>springfield-ma': { stops: ['Brookfield','Palmer'], via: [[-72.1,42.21],[-72.33,42.16]] },
      'springfield-ma>pittsfield': { stops: ['Westfield','Chester'], via: [[-72.75,42.12],[-72.98,42.28]] },
      'pittsfield>chatham': { stops: ['West Stockbridge'], via: [[-73.37,42.33]] },
    },
    'boston-worcester': {
      'boston>worcester': { stops: ['Natick','Framingham','Westborough'], via: [[-71.35,42.28],[-71.42,42.28],[-71.62,42.27]] },
    },
    'hartford-new-haven': {
      'new-haven>meriden': { stops: ['Wallingford'], via: [[-72.82,41.46]] },
      'hartford>springfield-ma': { stops: ['Windsor Locks'], via: [[-72.63,41.93]] },
    },
    'new-haven': {
      'new-york>stamford': { stops: ['New Rochelle','Port Chester'], via: [[-73.78,40.91],[-73.67,41]] },
      'stamford>bridgeport': { stops: ['Norwalk'], via: [[-73.41,41.12]] },
      'bridgeport>new-haven': { stops: ['Milford'], via: [[-73.06,41.22]] },
    },
  },
  'pacific-race-1864': {
    'chicago-north-western': {
      'chicago>freeport': { stops: ['Elgin'], via: [[-88.28,42.04]] },
      'chicago>clinton': { stops: ['Dixon','Sterling'], via: [[-89.48,41.84],[-89.7,41.79]] },
      'clinton>cedar-rapids': { stops: ['De Witt'], via: [[-90.54,41.82]] },
    },
    'chicago-milwaukee': {
      'chicago>milwaukee': { stops: ['Kenosha','Racine'], via: [[-87.82,42.58],[-87.78,42.73]] },
    },
    'cbq': {
      'galesburg>burlington': { stops: ['Monmouth'], via: [[-90.65,40.91]] },
    },
    'hannibal-st-joseph': {
      'macon>cameron': { stops: ['Brookfield'], via: [[-93.07,39.78]] },
    },
    'pacific-of-missouri': {
      'jefferson-city>sedalia': { stops: ['Otterville'], via: [[-92.99,38.7]] },
    },
    'illinois-central': {
      'freeport>dubuque': { stops: ['Galena'], via: [[-90.43,42.42]] },
    },
    'dubuque-sioux-city': {
      'dubuque>cedar-falls': { stops: ['Manchester'], via: [[-91.46,42.48]] },
    },
    'milwaukee-st-paul': {
      'milwaukee>madison': { stops: ['Waukesha'], via: [[-88.23,43.01]] },
      'milwaukee>la-crosse': { stops: ['Watertown'], via: [[-88.73,43.19]] },
    },
  },
  'gateway-1847': {
    'madison-indianapolis': {
      'columbus>franklin': { stops: ['Edinburgh'], via: [[-85.967,39.354]] },
    },
    'erie-kalamazoo': {
      'toledo>adrian': { stops: ['Blissfield'], via: [[-83.863,41.832]] },
    },
    'michigan-southern': {
      'monroe>adrian': { stops: ['Dundee'], via: [[-83.66,41.957]] },
      'adrian>hillsdale': { stops: ['Hudson'], via: [[-84.354,41.855]] },
    },
    'michigan-central': {
      'ann-arbor>jackson-mi': { stops: ['Chelsea'], via: [[-84.02,42.318]] },
      'jackson-mi>marshall-mi': { stops: ['Albion'], via: [[-84.753,42.243]] },
      'battle-creek>kalamazoo': { stops: ['Galesburg'], via: [[-85.418,42.289]] },
    },
    'little-miami': {
      'cincinnati>xenia': { stops: ['Waynesville'], via: [[-84.087,39.53]] },
      'xenia>springfield-oh': { stops: ['Yellow Springs'], via: [[-83.886,39.806]] },
    },
    'mad-river': {
      'sandusky-oh>tiffin': { stops: ['Clyde'], via: [[-82.975,41.304]] },
      'tiffin>kenton-oh': { stops: ['Carey'], via: [[-83.382,40.953]] },
    },
  },
  'south-1865': {
    'bo-washington': {
      'baltimore>washington': { stops: ['Laurel'], via: [[-76.85,39.1]] },
    },
    'orange-alexandria': {
      'alexandria-va>gordonsville': { stops: ['Orange'], via: [[-78.11,38.25]] },
    },
    'rfp': {
      'richmond-va>fredericksburg': { stops: ['Hanover Junction'], via: [[-77.45,37.87]] },
    },
    'virginia-central': {
      'richmond-va>gordonsville': { stops: ['Louisa'], via: [[-78,38.03]] },
      'charlottesville>staunton': { stops: ['Waynesboro'], via: [[-78.89,38.07]] },
    },
    'petersburg-rr': {
      'petersburg>weldon': { stops: ['Stony Creek','Hicksford'], via: [[-77.4,36.95],[-77.54,36.69]] },
    },
    'richmond-danville': {
      'richmond-va>burkeville': { stops: ['Amelia'], via: [[-77.98,37.34]] },
      'burkeville>danville': { stops: ['Keysville'], via: [[-78.48,37.04]] },
      'danville>greensboro': { stops: ['Reidsville'], via: [[-79.66,36.35]] },
    },
    'south-side': {
      'burkeville>lynchburg': { stops: ['Pamplin','Appomattox'], via: [[-78.68,37.26],[-78.83,37.36]] },
    },
    'virginia-tennessee': {
      'lynchburg>big-lick': { stops: ['Liberty'], via: [[-79.52,37.33]] },
      'big-lick>wytheville': { stops: ['Christiansburg','Central Depot','Pulaski'], via: [[-80.41,37.13],[-80.57,37.13],[-80.78,37.05]] },
      'wytheville>bristol': { stops: ['Marion','Abingdon'], via: [[-81.52,36.83],[-81.98,36.71]] },
    },
    'wilmington-weldon': {
      'wilmington-nc>goldsboro': { stops: ['Burgaw'], via: [[-77.93,34.55]] },
      'goldsboro>weldon': { stops: ['Wilson','Rocky Mount','Enfield'], via: [[-77.92,35.72],[-77.79,35.94],[-77.67,36.18]] },
    },
    'north-carolina': {
      'greensboro>salisbury': { stops: ['High Point'], via: [[-80,35.96]] },
    },
    'atlantic-nc': {
      'goldsboro>new-bern': { stops: ['Kinston'], via: [[-77.58,35.26]] },
    },
    'western-nc': {
      'salisbury>morganton': { stops: ['Hickory'], via: [[-81.34,35.73]] },
    },
    'northeastern': {
      'charleston>florence': { stops: ['Kingstree'], via: [[-79.83,33.67]] },
    },
    'south-carolina-rr': {
      'branchville>aiken': { stops: ['Blackville'], via: [[-81.27,33.36]] },
    },
    'georgia-rr': {
      'augusta>atlanta': { stops: ['Thomson','Crawfordville','Madison','Social Circle','Conyers'], via: [[-82.5,33.47],[-82.9,33.55],[-83.47,33.6],[-83.72,33.66],[-84.02,33.67]] },
    },
    'central-georgia': {
      'savannah>millen': { stops: ['Guyton'], via: [[-81.39,32.31]] },
      'millen>macon': { stops: ['Gordon'], via: [[-83.33,32.88]] },
    },
    'macon-western': {
      'macon>griffin': { stops: ['Forsyth'], via: [[-83.94,33.03]] },
      'griffin>atlanta': { stops: ['Jonesboro'], via: [[-84.35,33.52]] },
    },
    'southwestern-ga': {
      'macon>americus': { stops: ['Fort Valley','Montezuma'], via: [[-83.89,32.55],[-84.03,32.3]] },
      'americus>albany-ga': { stops: ['Smithville'], via: [[-84.25,31.9]] },
    },
    'western-atlantic': {
      'cartersville>dalton': { stops: ['Calhoun'], via: [[-84.95,34.5]] },
      'dalton>chattanooga': { stops: ['Ringgold'], via: [[-85.11,34.92]] },
    },
    'atlanta-west-point': {
      'atlanta>west-point': { stops: ['Hogansville'], via: [[-84.92,33.17]] },
    },
    'atlantic-gulf': {
      'jesup>waycross': { stops: ['Blackshear'], via: [[-82.24,31.3]] },
      'valdosta>thomasville': { stops: ['Quitman'], via: [[-83.56,30.78]] },
    },
    'florida-rr': {
      'fernandina>gainesville-fl': { stops: ['Starke','Waldo'], via: [[-82.11,29.94],[-82.17,29.79]] },
      'gainesville-fl>cedar-key': { stops: ['Archer','Bronson'], via: [[-82.52,29.53],[-82.64,29.45]] },
    },
    'florida-atlantic-gulf': {
      'jacksonville>lake-city': { stops: ['Baldwin'], via: [[-81.97,30.3]] },
    },
    'pensacola-georgia': {
      'lake-city>tallahassee': { stops: ['Live Oak'], via: [[-82.98,30.29]] },
    },
    'alabama-mississippi': {
      'selma>demopolis': { stops: ['Uniontown'], via: [[-87.51,32.45]] },
    },
    'nashville-chattanooga': {
      'murfreesboro>stevenson': { stops: ['Decherd','Cowan'], via: [[-86.08,35.21],[-86.01,35.16]] },
    },
    'mobile-ohio': {
      'mobile>meridian': { stops: ['Citronelle'], via: [[-88.23,31.09]] },
      'columbus-ms>corinth': { stops: ['Booneville'], via: [[-88.57,34.66]] },
      'jackson-tn>columbus-ky': { stops: ['Humboldt','Trenton','Union City'], via: [[-88.92,35.82],[-88.94,35.98],[-89.06,36.42]] },
    },
    'southern-mississippi': {
      'vicksburg>jackson-ms': { stops: ['Edwards','Bolton'], via: [[-90.61,32.33],[-90.46,32.35]] },
      'jackson-ms>meridian': { stops: ['Brandon','Morton','Forest','Newton'], via: [[-89.99,32.27],[-89.65,32.35],[-89.47,32.36],[-89.16,32.32]] },
    },
    'new-orleans-jackson': {
      'brookhaven>jackson-ms': { stops: ['Wesson','Crystal Springs'], via: [[-90.4,31.7],[-90.36,31.99]] },
    },
    'mississippi-central': {
      'grenada>holly-springs': { stops: ['Water Valley'], via: [[-89.63,34.15]] },
      'grand-junction>jackson-tn': { stops: ['Bolivar'], via: [[-88.99,35.26]] },
    },
    'mississippi-tennessee': {
      'memphis>grenada': { stops: ['Hernando','Senatobia','Batesville'], via: [[-89.99,34.82],[-89.97,34.62],[-89.94,34.31]] },
    },
    'new-orleans-opelousas': {
      'new-orleans>brashear': { stops: ['Thibodaux'], via: [[-90.82,29.8]] },
    },
    'memphis-little-rock': {
      'devalls-bluff>little-rock': { stops: ['Lonoke'], via: [[-91.9,34.78]] },
    },
  },
  'germany-1844': {
    'leipzig-dresden': {
      'leipzig>riesa': { stops: ['Wurzen','Oschatz'], via: [[12.74,51.37],[13.11,51.3]] },
    },
    'magdeburg-leipzig': {
      'magdeburg>kothen': { stops: ['Schönebeck'], via: [[11.74,52.02]] },
    },
    'lower-silesian': {
      'berlin>frankfurt-oder': { stops: ['Köpenick','Fürstenwalde'], via: [[13.58,52.45],[14.06,52.36]] },
    },
    'upper-silesian': {
      'breslau>brieg': { stops: ['Ohlau'], via: [[17.29,50.94]] },
    },
  },
  'japan-1881': {
    'jp-state': {
      'jp-kobe>jp-osaka': { stops: ['Nishinomiya'], via: [[135.34,34.74]] },
      'jp-osaka>jp-kyoto': { stops: ['Ibaraki','Takatsuki','Yamazaki'], via: [[135.57,34.82],[135.62,34.85],[135.68,34.89]] },
    },
    'jp-horonai': {
      'jp-otaru>jp-sapporo': { stops: ['Zenibako'], via: [[141.17,43.13]] },
    },
  },
  'world-south-america': {
    'sa-central-argentine': {
      'sa-buenos-aires>sa-rosario': { stops: ['Campana','Zárate','Baradero','San Pedro'], via: [[-58.96,-34.16],[-59.03,-34.1],[-59.5,-33.81],[-59.67,-33.68]] },
      'sa-rosario>sa-villa-maria': { stops: ['Cañada de Gómez','Marcos Juárez'], via: [[-61.39,-32.82],[-62.1,-32.7]] },
      'sa-villa-maria>sa-cordoba': { stops: ['Oncativo','Río Segundo'], via: [[-63.68,-31.91],[-63.91,-31.65]] },
    },
    'sa-great-southern': {
      'sa-buenos-aires>sa-azul': { stops: ['Cañuelas'], via: [[-58.76,-35.05]] },
      'sa-azul>sa-bahia-blanca': { stops: ['Coronel Pringles'], via: [[-61.36,-37.98]] },
      'sa-buenos-aires>sa-la-plata': { stops: ['Quilmes'], via: [[-58.25,-34.72]] },
    },
    'sa-western-argentine': {
      'sa-buenos-aires>sa-mercedes': { stops: ['Moreno'], via: [[-58.79,-34.65]] },
    },
    'sa-pacific-argentine': {
      'sa-mercedes>sa-junin': { stops: ['Chacabuco'], via: [[-60.47,-34.64]] },
    },
    'sa-central-uruguay': {
      'sa-montevideo>sa-durazno': { stops: ['Canelones'], via: [[-56.28,-34.52]] },
      'sa-durazno>sa-paysandu': { stops: ['Young'], via: [[-57.63,-32.69]] },
    },
    'sa-paraguay-central': {
      'sa-asuncion>sa-villa-rica': { stops: ['Ypacaraí'], via: [[-57.28,-25.4]] },
    },
    'sa-chilean-state': {
      'sa-talca>sa-chillan': { stops: ['San Carlos'], via: [[-71.96,-36.42]] },
      'sa-chillan>sa-temuco': { stops: ['Los Ángeles','Collipulli'], via: [[-72.35,-37.47],[-72.43,-37.95]] },
    },
    'sa-copiapo-railway': {
      'sa-copiapo>sa-la-serena': { stops: ['Vallenar'], via: [[-70.76,-28.58]] },
    },
    'sa-peru-central': {
      'sa-lima>sa-la-oroya': { stops: ['Chosica','San Mateo'], via: [[-76.69,-11.94],[-76.3,-11.76]] },
    },
    'sa-panama-railroad': {
      'sa-colon>sa-panama': { stops: ['Matachín','Culebra'], via: [[-79.7,9.1],[-79.65,9.05]] },
    },
    'sa-demerara': {
      'sa-georgetown>sa-new-amsterdam': { stops: ['Mahaica','Mahaicony'], via: [[-57.93,6.67],[-57.8,6.56]] },
    },
    'sa-central-brazil': {
      'sa-rio>sa-barra-mansa': { stops: ['Piraí'], via: [[-43.9,-22.63]] },
      'sa-barra-mansa>sa-sao-paulo': { stops: ['Jacareí'], via: [[-45.97,-23.3]] },
      'sa-rio>sa-juiz-de-fora': { stops: ['Paraíba do Sul'], via: [[-43.29,-22.16]] },
    },
    'sa-sao-paulo-railway': {
      'sa-sao-paulo>sa-campinas': { stops: ['Jundiaí'], via: [[-46.88,-23.19]] },
    },
    'sa-mogiana': {
      'sa-campinas>sa-ribeirao-preto': { stops: ['Pirassununga','Porto Ferreira'], via: [[-47.43,-21.99],[-47.48,-21.85]] },
      'sa-ribeirao-preto>sa-uberaba': { stops: ['Orlândia'], via: [[-47.89,-20.72]] },
    },
    'sa-sorocabana': {
      'sa-sao-paulo>sa-sorocaba': { stops: ['São Roque'], via: [[-47.14,-23.53]] },
    },
    'sa-great-western-brazil': {
      'sa-recife>sa-paraiba': { stops: ['Igarassu'], via: [[-34.91,-7.83]] },
    },
    'sa-parana-railway': {
      'sa-paranagua>sa-curitiba': { stops: ['Morretes'], via: [[-48.83,-25.47]] },
    },
  },
  'world-europe': {
    'eu-north-western': {
      'eu-london>eu-birmingham': { stops: ['Watford'], via: [[-0.4,51.66]] },
      'eu-birmingham>eu-liverpool': { stops: ['Wolverhampton'], via: [[-2.13,52.59]] },
      'eu-liverpool>eu-manchester': { stops: ['Warrington'], via: [[-2.59,53.39]] },
      'eu-birmingham>eu-manchester': { stops: ['Macclesfield'], via: [[-2.13,53.26]] },
      'eu-manchester>eu-carlisle': { stops: ['Kendal','Penrith'], via: [[-2.75,54.33],[-2.75,54.66]] },
      'eu-carlisle>eu-glasgow': { stops: ['Lockerbie','Beattock'], via: [[-3.35,55.12],[-3.46,55.31]] },
    },
    'eu-great-western': {
      'eu-london>eu-bristol': { stops: ['Chippenham'], via: [[-2.12,51.46]] },
      'eu-bristol>eu-plymouth': { stops: ['Bridgwater','Exeter'], via: [[-3,51.13],[-3.53,50.72]] },
    },
    'eu-great-northern': {
      'eu-london>eu-leeds': { stops: ['Wakefield'], via: [[-1.5,53.68]] },
      'eu-leeds>eu-newcastle': { stops: ['Darlington','Durham'], via: [[-1.55,54.52],[-1.57,54.78]] },
      'eu-edinburgh>eu-aberdeen': { stops: ['Montrose','Stonehaven'], via: [[-2.48,56.71],[-2.22,56.96]] },
      'eu-leeds>eu-hull': { stops: ['Selby','Howden'], via: [[-1.07,53.78],[-0.87,53.75]] },
    },
    'eu-great-southern-ireland': {
      'eu-dublin>eu-limerick': { stops: ['Kildare','Maryborough'], via: [[-6.91,53.16],[-7.3,53.03]] },
    },
    'eu-nord': {
      'eu-amiens>eu-lille': { stops: ['Arras'], via: [[2.78,50.29]] },
    },
    'eu-est': {
      'eu-paris>eu-reims': { stops: ['Château-Thierry'], via: [[3.4,49.05]] },
    },
    'eu-plm': {
      'eu-paris>eu-dijon': { stops: ['Tonnerre'], via: [[3.97,47.86]] },
      'eu-dijon>eu-lyon': { stops: ['Mâcon'], via: [[4.83,46.31]] },
      'eu-lyon>eu-marseille': { stops: ['Vienne'], via: [[4.87,45.52]] },
      'eu-lyon>eu-saint-etienne': { stops: ['Rive-de-Gier'], via: [[4.62,45.53]] },
    },
    'eu-paris-orleans': {
      'eu-paris>eu-orleans': { stops: ['Étampes'], via: [[2.16,48.43]] },
      'eu-tours>eu-bordeaux': { stops: ['Poitiers'], via: [[0.34,46.58]] },
      'eu-orleans>eu-limoges': { stops: ['Argenton'], via: [[1.52,46.59]] },
      'eu-limoges>eu-toulouse': { stops: ['Cahors','Montauban'], via: [[1.44,44.45],[1.35,44.02]] },
    },
    'eu-ouest': {
      'eu-paris>eu-le-mans': { stops: ['Versailles'], via: [[2.13,48.8]] },
      'eu-le-mans>eu-rennes': { stops: ['Laval','Vitré'], via: [[-0.77,48.07],[-1.2,48.12]] },
    },
    'eu-norte': {
      'eu-valladolid>eu-bilbao': { stops: ['Venta de Baños'], via: [[-4.49,41.92]] },
      'eu-valladolid>eu-santander': { stops: ['Palencia'], via: [[-4.53,42.01]] },
    },
    'eu-mza': {
      'eu-madrid>eu-zaragoza': { stops: ['Guadalajara','Calatayud'], via: [[-3.17,40.63],[-1.64,41.35]] },
    },
    'eu-portuguese': {
      'eu-lisbon>eu-badajoz': { stops: ['Estremoz','Elvas'], via: [[-7.59,38.84],[-7.16,38.88]] },
    },
    'eu-belgian-state': {
      'eu-brussels>eu-charleroi': { stops: ['Nivelles'], via: [[4.33,50.6]] },
      'eu-liege>eu-cologne': { stops: ['Aachen','Düren'], via: [[6.08,50.78],[6.48,50.8]] },
    },
    'eu-dutch-rhenish': {
      'eu-utrecht>eu-essen': { stops: ['Arnhem','Emmerich'], via: [[5.9,51.98],[6.25,51.83]] },
      'eu-utrecht>eu-rotterdam': { stops: ['Gouda'], via: [[4.71,52.01]] },
      'eu-rotterdam>eu-antwerp': { stops: ['Roosendaal'], via: [[4.46,51.53]] },
    },
    'eu-swiss-central': {
      'eu-bern>eu-geneva': { stops: ['Fribourg','Romont','Lausanne'], via: [[7.16,46.8],[6.92,46.7],[6.63,46.52]] },
      'eu-basel>eu-zurich': { stops: ['Baden'], via: [[8.31,47.47]] },
    },
    'eu-cologne-minden': {
      'eu-essen>eu-dortmund': { stops: ['Bochum'], via: [[7.22,51.48]] },
      'eu-dortmund>eu-hanover': { stops: ['Hamm'], via: [[7.82,51.68]] },
    },
    'eu-berlin-hamburg': {
      'eu-berlin>eu-hamburg': { stops: ['Spandau','Wittenberge'], via: [[13.2,52.54],[11.75,53]] },
    },
    'eu-potsdam-magdeburg': {
      'eu-berlin>eu-magdeburg': { stops: ['Potsdam'], via: [[13.06,52.4]] },
      'eu-magdeburg>eu-hanover': { stops: ['Helmstedt','Brunswick'], via: [[11.01,52.23],[10.52,52.27]] },
    },
    'eu-upper-silesian': {
      'eu-berlin>eu-breslau': { stops: ['Guben'], via: [[14.72,51.95]] },
      'eu-breslau>eu-kattowitz': { stops: ['Oppeln'], via: [[17.93,50.67]] },
      'eu-stettin>eu-berlin': { stops: ['Angermünde','Eberswalde'], via: [[14,53.02],[13.82,52.83]] },
    },
    'eu-main-rhine': {
      'eu-frankfurt>eu-mannheim': { stops: ['Darmstadt','Bensheim'], via: [[8.65,49.87],[8.62,49.68]] },
      'eu-frankfurt>eu-kassel': { stops: ['Friedberg'], via: [[8.75,50.33]] },
    },
    'eu-bavarian': {
      'eu-munich>eu-nuremberg': { stops: ['Ingolstadt'], via: [[11.42,48.76]] },
      'eu-nuremberg>eu-frankfurt': { stops: ['Würzburg','Aschaffenburg'], via: [[9.93,49.79],[9.15,49.97]] },
      'eu-munich>eu-stuttgart': { stops: ['Augsburg','Geislingen','Göppingen'], via: [[10.9,48.37],[9.83,48.62],[9.65,48.7]] },
      'eu-munich>eu-salzburg': { stops: ['Traunstein'], via: [[12.64,47.87]] },
    },
    'eu-upper-italian': {
      'eu-turin>eu-milan': { stops: ['Vercelli'], via: [[8.42,45.32]] },
      'eu-milan>eu-verona': { stops: ['Desenzano'], via: [[10.54,45.47]] },
      'eu-verona>eu-venice': { stops: ['Padua'], via: [[11.88,45.41]] },
      'eu-milan>eu-bologna': { stops: ['Lodi','Modena'], via: [[9.5,45.31],[10.93,44.65]] },
      'eu-florence>eu-leghorn': { stops: ['Empoli'], via: [[10.95,43.72]] },
    },
    'eu-southern-italian': {
      'eu-bologna>eu-ancona': { stops: ['Imola','Faenza','Forlì','Cesena','Pesaro','Senigallia'], via: [[11.71,44.35],[11.88,44.29],[12.04,44.22],[12.24,44.14],[12.91,43.91],[13.22,43.71]] },
      'eu-ancona>eu-foggia': { stops: ['Termoli'], via: [[14.99,42]] },
      'eu-foggia>eu-bari': { stops: ['Barletta','Trani'], via: [[16.28,41.32],[16.42,41.28]] },
      'eu-bari>eu-brindisi': { stops: ['Monopoli'], via: [[17.3,40.95]] },
      'eu-foggia>eu-naples': { stops: ['Benevento'], via: [[14.78,41.13]] },
    },
    'eu-roman': {
      'eu-rome>eu-naples': { stops: ['Velletri'], via: [[12.78,41.69]] },
    },
    'eu-sudbahn': {
      'eu-vienna>eu-graz': { stops: ['Gloggnitz'], via: [[15.94,47.68]] },
      'eu-verona>eu-innsbruck': { stops: ['Rovereto','Trento'], via: [[11.04,45.89],[11.12,46.07]] },
    },
    'eu-nordbahn': {
      'eu-brunn>eu-ostrau': { stops: ['Prerau'], via: [[17.45,49.46]] },
    },
    'eu-westbahn': {
      'eu-vienna>eu-linz': { stops: ['St. Pölten'], via: [[15.63,48.2]] },
      'eu-linz>eu-salzburg': { stops: ['Wels','Vöcklabruck'], via: [[14.03,48.16],[13.65,48]] },
    },
    'eu-staatsbahn': {
      'eu-dresden>eu-prague': { stops: ['Aussig','Leitmeritz'], via: [[14.03,50.66],[14.13,50.53]] },
      'eu-pressburg>eu-budapest': { stops: ['Komorn'], via: [[18.13,47.76]] },
    },
    'eu-galician': {
      'eu-cracow>eu-lemberg': { stops: ['Tarnów'], via: [[20.99,50.01]] },
    },
    'eu-warsaw-vienna': {
      'eu-warsaw>eu-lodz': { stops: ['Skierniewice'], via: [[20.15,51.96]] },
      'eu-lodz>eu-kattowitz': { stops: ['Częstochowa'], via: [[19.12,50.81]] },
    },
    'eu-swedish-state': {
      'eu-orebro>eu-gothenburg': { stops: ['Alingsås'], via: [[12.53,57.93]] },
      'eu-stockholm>eu-norrkoping': { stops: ['Södertälje'], via: [[17.63,59.2]] },
      'eu-norrkoping>eu-malmo': { stops: ['Lund'], via: [[13.19,55.7]] },
      'eu-orebro>eu-christiania': { stops: ['Arvika'], via: [[12.59,59.65]] },
    },
    'eu-oriental': {
      'eu-constantinople>eu-adrianople': { stops: ['Lüleburgaz'], via: [[27.36,41.4]] },
      'eu-salonica>eu-uskub': { stops: ['Veles'], via: [[21.78,41.72]] },
    },
  },
  'world-russia': {
    'ru-nikolaevsky': {
      'ru-petersburg>ru-bologoye': { stops: ['Malaya Vishera'], via: [[32.36,58.85]] },
      'ru-bologoye>ru-tver': { stops: ['Vyshny Volochek','Likhoslavl'], via: [[34.56,57.59],[35.47,57.13]] },
      'ru-tver>ru-moscow': { stops: ['Klin','Podsolnechnaya'], via: [[36.73,56.33],[36.98,56.18]] },
    },
    'ru-petersburg-warsaw': {
      'ru-petersburg>ru-pskov': { stops: ['Gatchina'], via: [[30.11,59.57]] },
      'ru-vilna>ru-grodno': { stops: ['Orany'], via: [[24.37,54.13]] },
      'ru-bialystok>ru-warsaw': { stops: ['Lapy','Malkinia'], via: [[22.88,52.99],[22.03,52.69]] },
      'ru-vilna>ru-kovno': { stops: ['Koshedary'], via: [[24.48,54.86]] },
    },
    'ru-moscow-nizhny': {
      'ru-moscow>ru-vladimir': { stops: ['Bogorodsk','Pokrov'], via: [[38.45,55.86],[39.18,55.92]] },
      'ru-vladimir>ru-nizhny': { stops: ['Vyazniki','Gorokhovets'], via: [[42.17,56.24],[42.69,56.2]] },
    },
    'ru-moscow-ryazan': {
      'ru-moscow>ru-ryazan': { stops: ['Bronnitsy','Kolomna','Lukhovitsy'], via: [[38.26,55.42],[38.78,55.1],[39.03,54.97]] },
    },
    'ru-ryazan-kozlov': {
      'ru-ryazan>ru-kozlov': { stops: ['Ryazhsk','Ranenburg'], via: [[40.08,53.71],[40.39,53.26]] },
    },
    'ru-moscow-kursk': {
      'ru-moscow>ru-tula': { stops: ['Podolsk'], via: [[37.55,55.43]] },
      'ru-tula>ru-orel': { stops: ['Mtsensk'], via: [[36.56,53.28]] },
    },
    'ru-kursk-kiev': {
      'ru-konotop>ru-kiev': { stops: ['Bakhmach'], via: [[32.82,51.18]] },
    },
    'ru-odessa-railway': {
      'ru-elisavetgrad>ru-kremenchug': { stops: ['Znamenka'], via: [[32.66,48.71]] },
      'ru-poltava>ru-kharkov': { stops: ['Lyubotin'], via: [[35.93,49.95]] },
      'ru-vinnitsa>ru-odessa': { stops: ['Birzula'], via: [[29.6,47.75]] },
    },
    'ru-moscow-brest': {
      'ru-moscow>ru-vyazma': { stops: ['Mozhaisk'], via: [[36.03,55.5]] },
      'ru-minsk>ru-brest': { stops: ['Baranovichi'], via: [[26,53.13]] },
    },
    'ru-warsaw-terespol': {
      'ru-warsaw>ru-brest': { stops: ['Mińsk Mazowiecki','Siedlce'], via: [[21.56,52.18],[22.26,52.17]] },
    },
    'ru-warsaw-vienna': {
      'ru-warsaw>ru-lodz': { stops: ['Skierniewice'], via: [[20.15,51.96]] },
    },
    'ru-riga-dunaburg': {
      'ru-riga>ru-dunaburg': { stops: ['Friedrichstadt'], via: [[25.08,56.61]] },
    },
    'ru-orel-vitebsk': {
      'ru-dunaburg>ru-vitebsk': { stops: ['Polotsk'], via: [[28.79,55.49]] },
      'ru-vitebsk>ru-smolensk': { stops: ['Rudnya'], via: [[31.11,54.95]] },
      'ru-bryansk>ru-orel': { stops: ['Karachev'], via: [[34.98,53.12]] },
      'ru-orel>ru-yelets': { stops: ['Verkhovye'], via: [[37.33,52.81]] },
    },
    'ru-baltic': {
      'ru-narva>ru-reval': { stops: ['Jõhvi','Wesenberg'], via: [[27.41,59.36],[26.36,59.35]] },
    },
    'ru-yaroslavl-railway': {
      'ru-moscow>ru-yaroslavl': { stops: ['Pereslavl','Rostov Veliky'], via: [[38.84,56.74],[39.41,57.19]] },
    },
    'ru-finnish-state': {
      'ru-vyborg>ru-petersburg': { stops: ['Terijoki'], via: [[29.79,60.17]] },
    },
    'ru-galician': {
      'ru-cracow>ru-lemberg': { stops: ['Tarnów'], via: [[20.99,50.01]] },
    },
  },
  'world-india': {
    'in-east-indian': {
      'in-burdwan>in-raniganj': { stops: ['Panagarh'], via: [[87.43,23.45]] },
      'in-bhagalpur>in-patna': { stops: ['Jamalpur','Monghyr','Barh'], via: [[86.49,25.31],[86.47,25.38],[85.71,25.48]] },
      'in-patna>in-benares': { stops: ['Arrah'], via: [[84.66,25.56]] },
    },
    'in-great-indian-peninsula': {
      'in-bombay>in-nasik': { stops: ['Thana','Kalyan','Kasara','Igatpuri'], via: [[72.98,19.2],[73.13,19.24],[73.47,19.65],[73.56,19.7]] },
      'in-bhusawal>in-akola': { stops: ['Malkapur','Shegaon'], via: [[76.21,20.88],[76.69,20.79]] },
      'in-bombay>in-poona': { stops: ['Lonavla'], via: [[73.41,18.75]] },
      'in-poona>in-sholapur': { stops: ['Mohol'], via: [[75.64,17.81]] },
      'in-sholapur>in-gulbarga': { stops: ['Akalkot'], via: [[76.21,17.52]] },
    },
    'in-bombay-baroda': {
      'in-surat>in-baroda': { stops: ['Broach'], via: [[72.99,21.71]] },
      'in-baroda>in-ahmedabad': { stops: ['Anand','Nadiad'], via: [[72.95,22.56],[72.86,22.69]] },
    },
    'in-madras-railway': {
      'in-madras>in-cuddapah': { stops: ['Rajampet'], via: [[79.16,14.19]] },
      'in-cuddapah>in-guntakal': { stops: ['Yerraguntla','Tadipatri'], via: [[78.53,14.64],[78.01,14.91]] },
      'in-guntakal>in-gulbarga': { stops: ['Adoni','Shahabad'], via: [[77.28,15.63],[76.93,17.13]] },
      'in-madras>in-bangalore': { stops: ['Arkonam','Bangarapet'], via: [[79.67,13.08],[78.18,12.99]] },
    },
    'in-sind-punjab-delhi': {
      'in-ambala>in-ludhiana': { stops: ['Rajpura','Sirhind','Khanna'], via: [[76.6,30.48],[76.38,30.64],[76.22,30.7]] },
    },
    'in-indus-valley': {
      'in-hyderabad-sind>in-sukkur': { stops: ['Hala'], via: [[68.42,25.82]] },
    },
    'in-oudh-rohilkhand': {
      'in-benares>in-fyzabad': { stops: ['Jaunpur'], via: [[82.69,25.75]] },
      'in-lucknow>in-bareilly': { stops: ['Shahjahanpur'], via: [[79.91,27.88]] },
      'in-lucknow>in-cawnpore': { stops: ['Unao'], via: [[80.49,26.55]] },
    },
    'in-rajputana-malwa': {
      'in-delhi>in-jaipur': { stops: ['Gurgaon'], via: [[77.03,28.46]] },
      'in-jaipur>in-ajmer': { stops: ['Kishangarh'], via: [[74.86,26.59]] },
      'in-agra>in-jaipur': { stops: ['Bandikui'], via: [[76.57,27.05]] },
      'in-ajmer>in-ratlam': { stops: ['Nimach'], via: [[74.87,24.47]] },
    },
    'in-nizams': {
      'in-gulbarga>in-hyderabad': { stops: ['Vikarabad'], via: [[77.9,17.34]] },
    },
    'in-ceylon-railway': {
      'in-colombo>in-kandy': { stops: ['Kadugannawa'], via: [[80.52,7.25]] },
      'in-colombo>in-galle': { stops: ['Panadura','Kalutara'], via: [[79.92,6.71],[79.98,6.58]] },
    },
    'in-burma-state': {
      'in-rangoon>in-prome': { stops: ['Tharrawaddy','Letpadan'], via: [[95.77,17.65],[95.75,17.79]] },
    },
  },
  'world-china': {
    'cn-north-china': {
      'cn-peking>cn-tientsin': { stops: ['Yangtsun'], via: [[117.05,39.36]] },
      'cn-tangshan>cn-shanhaikwan': { stops: ['Luanchow'], via: [[118.7,39.74]] },
    },
    'cn-peking-hankow': {
      'cn-peking>cn-paotingfu': { stops: ['Chochow','Kaopeitien','Tinghsing'], via: [[115.97,39.49],[115.88,39.33],[115.8,39.27]] },
      'cn-paotingfu>cn-shihkiachwang': { stops: ['Tinghsien'], via: [[114.99,38.52]] },
      'cn-shihkiachwang>cn-shuntehfu': { stops: ['Lincheng'], via: [[114.5,37.44]] },
      'cn-shuntehfu>cn-anyang': { stops: ['Hantan','Tzechow'], via: [[114.49,36.6],[114.38,36.37]] },
      'cn-anyang>cn-chengchow': { stops: ['Weihwei'], via: [[113.9,35.3]] },
      'cn-chengchow>cn-sinyang': { stops: ['Hsuchang','Mingkang'], via: [[113.82,34.03],[114.08,32.46]] },
      'cn-sinyang>cn-hankow': { stops: ['Wushengkwan'], via: [[114.05,31.8]] },
    },
    'cn-shantung-railway': {
      'cn-tsingtao>cn-weihsien': { stops: ['Kiaochow','Kaomi'], via: [[120,36.29],[119.75,36.38]] },
      'cn-weihsien>cn-tsinan': { stops: ['Tsingchow'], via: [[118.48,36.69]] },
    },
    'cn-south-manchuria': {
      'cn-dairen>cn-newchwang': { stops: ['Kinchow'], via: [[121.71,39.1]] },
      'cn-mukden>cn-changchun': { stops: ['Tiehling','Kaiyuan'], via: [[123.84,42.29],[124.04,42.54]] },
    },
    'cn-chinese-eastern': {
      'cn-changchun>cn-harbin': { stops: ['Taolaichao','Shwangchengpu'], via: [[125.96,44.75],[126.3,45.38]] },
      'cn-harbin>cn-ninguta': { stops: ['Acheng','Imienpo'], via: [[126.95,45.55],[128.05,45.07]] },
    },
    'cn-shansi-railway': {
      'cn-shihkiachwang>cn-taiyuan': { stops: ['Niangtzekwan','Shouyang'], via: [[113.93,37.97],[113.17,37.89]] },
    },
    'cn-pienlo': {
      'cn-kaifeng>cn-chengchow': { stops: ['Chungmou'], via: [[113.98,34.72]] },
      'cn-chengchow>cn-loyang': { stops: ['Kunghsien','Yenshih'], via: [[112.98,34.75],[112.79,34.73]] },
    },
    'cn-shanghai-nanking': {
      'cn-shanghai>cn-soochow': { stops: ['Nanziang'], via: [[121.3,31.3]] },
      'cn-wusih>cn-chinkiang': { stops: ['Changchow'], via: [[119.95,31.78]] },
    },
    'cn-yunnan-railway': {
      'cn-haiphong>cn-hanoi': { stops: ['Haiduong'], via: [[106.33,20.94]] },
      'cn-hanoi>cn-laokay': { stops: ['Viettri','Yenbay'], via: [[105.42,21.31],[104.87,21.71]] },
    },
    'cn-seoul-fusan': {
      'cn-seoul>cn-taiku': { stops: ['Waegwan'], via: [[128.4,35.99]] },
    },
    'cn-seoul-wiju': {
      'cn-seoul>cn-pyongyang': { stops: ['Songdo'], via: [[126.56,37.97]] },
      'cn-pyongyang>cn-wiju': { stops: ['Sonchon'], via: [[124.92,39.8]] },
    },
    'cn-formosa-railway': {
      'cn-taichu>cn-tainan': { stops: ['Toroku','Kagi','Shinei'], via: [[120.54,23.71],[120.45,23.48],[120.31,23.31]] },
    },
  },
};
