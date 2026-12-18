import type { RoadHistory } from './history';

// The roads of the Reconstruction South, for the Company History at the head
// of a road's log. Dates are as the standard histories give them.

export const SOUTH_HISTORIES: Record<string, RoadHistory> = {
  'bo-washington': {
    founders: 'The Baltimore and Ohio, under a Maryland charter, to bring the capital\'s trade to Baltimore.',
    milestones: [
      [1835, 'Opens from Relay to Washington, the first railroad into the capital.'],
      [1861, 'The only rail line into Washington when the war begins, and troops are rushed down it in April.'],
      [1872, 'The Pennsylvania\'s Baltimore and Potomac opens a rival line into the city.'],
    ],
  },
  'richmond-petersburg': {
    founders: 'Richmond and Petersburg merchants.',
    milestones: [
      [1838, 'Opens between the two cities, a link in the coast line from the North to the Carolinas.'],
      [1865, 'Its James River bridge burned in the evacuation of Richmond.'],
      [1898, 'Becomes part of the Atlantic Coast Line.'],
    ],
  },
  'petersburg-rr': {
    founders: 'Petersburg merchants, to take the Roanoke valley trade away from Norfolk.',
    milestones: [
      [1833, 'Opens from Petersburg to the Roanoke at Weldon.'],
      [1864, 'Cut by Grant\'s armies in the siege of Petersburg, and the Weldon Railroad battles are fought over it.'],
      [1898, 'Merged into the Atlantic Coast Line.'],
    ],
  },
  'richmond-danville': {
    founders: 'Richmond men, with a large subscription from the Commonwealth of Virginia.',
    milestones: [
      [1856, 'Opens from Richmond to Danville.'],
      [1864, 'The Confederate Piedmont Railroad links Danville to Greensboro, the last supply line to Lee\'s army.'],
      [1871, 'Leases the North Carolina Railroad, under the Pennsylvania\'s Southern Railway Security Company.'],
      [1886, 'Taken into the Richmond and West Point Terminal, the great Southern holding company.'],
      [1894, 'Reorganized by J. P. Morgan as the core of the Southern Railway.'],
    ],
  },
  'virginia-tennessee': {
    founders: 'Lynchburg men, with the state\'s money, to reach the Tennessee line.',
    milestones: [
      [1856, 'Opens from Lynchburg to Bristol.'],
      [1867, 'William Mahone becomes its president.'],
      [1870, 'Joined with the South Side and the Norfolk and Petersburg as the Atlantic, Mississippi and Ohio.'],
      [1881, 'Sold to Philadelphia interests and renamed the Norfolk and Western.'],
    ],
  },
  'raleigh-gaston': {
    founders: 'Raleigh men, with the state of North Carolina as a stockholder.',
    milestones: [
      [1840, 'Opens from Raleigh to Gaston on the Roanoke.'],
      [1853, 'Extended to Weldon.'],
      [1900, 'Becomes part of the Seaboard Air Line.'],
    ],
  },
  'wilmington-weldon': {
    founders: 'Wilmington merchants, chartered as the Wilmington and Raleigh.',
    milestones: [
      [1840, 'Opens 161 miles from Wilmington to Weldon, for a time the longest railroad in the world.'],
      [1865, 'Wilmington falls in February, and the road is the last to carry supplies from the blockade runners.'],
      [1898, 'The heart of the Atlantic Coast Line.'],
    ],
  },
  'north-carolina': {
    founders: 'The State of North Carolina, which held three quarters of the stock, and the men of the Piedmont.',
    milestones: [
      [1856, 'Opens from Goldsboro by Raleigh and Greensboro to Charlotte.'],
      [1871, 'Leased to the Richmond and Danville for thirty years.'],
      [1895, 'Leased to the Southern Railway for ninety-nine years.'],
    ],
  },
  'atlantic-nc': {
    founders: 'The State of North Carolina and the eastern counties.',
    milestones: [
      [1858, 'Opens from Goldsboro to New Bern and the sea at Morehead City.'],
      [1862, 'New Bern falls to the Union, and the road is cut for the rest of the war.'],
      [1904, 'Leased to the Norfolk and Southern.'],
    ],
  },
  'western-nc': {
    founders: 'The State of North Carolina, to cross the Blue Ridge to Tennessee.',
    milestones: [
      [1861, 'Reaches Morganton, and stops for the war.'],
      [1868, 'Its special tax bonds are sold by George Swepson and Milton Littlefield, and most of the money never reaches the road.'],
      [1879, 'Convict gangs finish the Swannanoa tunnel, and the road reaches Asheville in 1880.'],
      [1881, 'Sold to the Richmond and Danville.'],
    ],
  },
  'wilmington-manchester': {
    founders: 'Wilmington men, for a line west to the Wateree.',
    milestones: [
      [1853, 'Opens from Wilmington to Kingsville by Florence.'],
      [1870, 'Reorganized as the Wilmington, Columbia and Augusta.'],
      [1898, 'Merged into the Atlantic Coast Line.'],
    ],
  },
  northeastern: {
    founders: 'Charleston merchants.',
    milestones: [
      [1857, 'Opens from Charleston to Florence.'],
      [1898, 'Merged into the Atlantic Coast Line.'],
    ],
  },
  'south-carolina-rr': {
    founders: 'Charleston merchants, to take the cotton of the Savannah valley from Augusta.',
    milestones: [
      [1833, 'The Charleston and Hamburg opens 136 miles to the Savannah, then the longest railroad in the world. Its Best Friend of Charleston was the first American-built engine in regular service.'],
      [1842, 'The branch to Columbia opens.'],
      [1865, 'Sherman\'s army tears up most of the line and burns Columbia.'],
      [1881, 'Sold under foreclosure, later the South Carolina and Georgia, and in 1902 part of the Southern.'],
    ],
  },
  'charlotte-sc': {
    founders: 'Charlotte and Columbia men.',
    milestones: [
      [1852, 'Opens from Columbia to Charlotte.'],
      [1869, 'Joined with the Columbia and Augusta as the Charlotte, Columbia and Augusta, soon a Richmond and Danville road.'],
    ],
  },
  'greenville-columbia': {
    founders: 'Up-country planters and Columbia merchants.',
    milestones: [
      [1853, 'Opens from Columbia to Greenville.'],
      [1880, 'Reorganized as the Columbia and Greenville, and taken into the Richmond and Danville system.'],
    ],
  },
  'charleston-savannah': {
    founders: 'Charleston and Savannah men, to join the two ports.',
    milestones: [
      [1860, 'Opens along the coast between the two cities.'],
      [1865, 'Burned and broken by Sherman\'s march and the Union raids, with hardly a bridge left standing.'],
      [1880, 'Bought by Henry Plant, and part of the Plant System and in 1902 of the Atlantic Coast Line.'],
    ],
  },
  'georgia-rr': {
    founders: 'Augusta and Athens planters and merchants, with banking powers to pay for it.',
    milestones: [
      [1845, 'Reaches Marthasville, soon renamed Atlanta, from Augusta.'],
      [1864, 'Sherman tears up the line east of Atlanta on his march to the sea.'],
      [1881, 'Leased to William Wadley and the Central of Georgia, later to the Louisville and Nashville and the Atlantic Coast Line.'],
    ],
  },
  'central-georgia': {
    founders: 'Savannah merchants, with a bank to back it.',
    milestones: [
      [1843, 'Opens from Savannah to Macon, 190 miles.'],
      [1864, 'Sherman\'s march to the sea follows the road and destroys most of it.'],
      [1866, 'William Wadley, its president, has it running to Macon again within a year.'],
      [1888, 'Taken into the Richmond Terminal.'],
      [1895, 'Reorganized as the Central of Georgia Railway.'],
    ],
  },
  'macon-western': {
    founders: 'Macon men, as the Monroe Railroad.',
    milestones: [
      [1846, 'Opens from Macon to Atlanta.'],
      [1872, 'Merged into the Central of Georgia.'],
    ],
  },
  'southwestern-ga': {
    founders: 'Macon men, with the Central of Georgia behind them.',
    milestones: [
      [1851, 'Opens from Macon toward Americus and Columbus.'],
      [1869, 'Leased to the Central of Georgia.'],
    ],
  },
  'western-atlantic': {
    founders: 'The State of Georgia, which owned it outright.',
    milestones: [
      [1850, 'Opens from Atlanta to Chattanooga, the state\'s road to the West.'],
      [1862, 'Andrews\' raiders steal the engine General at Big Shanty and race it north.'],
      [1870, 'Leased for twenty years to a company led by Joseph E. Brown.'],
      [1890, 'Leased to the Nashville, Chattanooga and St. Louis.'],
    ],
  },
  'atlanta-west-point': {
    founders: 'Atlanta and Georgia Railroad men.',
    milestones: [
      [1854, 'Opens from Atlanta to West Point on the Chattahoochee.'],
      [1864, 'Wrecked in the Atlanta campaign.'],
      [1870, 'Run with the Western of Alabama as the Atlanta and West Point route.'],
    ],
  },
  'montgomery-west-point': {
    founders: 'Montgomery merchants.',
    milestones: [
      [1851, 'Reaches West Point from Montgomery.'],
      [1865, 'Wilson\'s raiders burn its shops and bridges.'],
      [1870, 'Reorganized as the Western Railroad of Alabama.'],
    ],
  },
  'atlantic-gulf': {
    founders: 'Savannah men, to reach the Gulf across south Georgia.',
    milestones: [
      [1856, 'Chartered.'],
      [1861, 'Reaches Thomasville.'],
      [1879, 'Bought at foreclosure by Henry Plant and renamed the Savannah, Florida and Western.'],
    ],
  },
  'brunswick-albany': {
    founders: 'Brunswick promoters, and after the war Hannibal Kimball, with Georgia\'s endorsement.',
    milestones: [
      [1856, 'Chartered as the Brunswick and Florida.'],
      [1869, 'Kimball takes it up with a state endorsement of fifteen thousand dollars a mile.'],
      [1872, 'The Redeemer legislature repudiates the endorsed bonds.'],
    ],
  },
  'florida-rr': {
    founders: 'David Levy Yulee, Florida\'s senator, with Northern money.',
    milestones: [
      [1861, 'Opens across the peninsula from Fernandina to Cedar Key.'],
      [1866, 'Sold at foreclosure, but Yulee keeps it.'],
      [1881, 'Becomes the Florida Transit, later part of the Seaboard Air Line.'],
    ],
  },
  'florida-atlantic-gulf': {
    founders: 'Jacksonville men.',
    milestones: [
      [1860, 'Opens from Jacksonville to Lake City.'],
      [1868, 'Joined with the Pensacola and Georgia under Littlefield\'s Jacksonville, Pensacola and Mobile.'],
    ],
  },
  'pensacola-georgia': {
    founders: 'Tallahassee planters.',
    milestones: [
      [1860, 'Opens from Tallahassee to Lake City.'],
      [1869, 'Taken into the Jacksonville, Pensacola and Mobile, whose state bonds were sold by Milton Littlefield.'],
      [1879, 'Sold under foreclosure, later part of the Seaboard.'],
    ],
  },
  'jacksonville-st-augustine': {
    founders: 'Jacksonville and St. Augustine men.',
    milestones: [
      [1883, 'The narrow-gauge Jacksonville, St. Augustine and Halifax River opens from the St. Johns.'],
      [1885, 'Bought by Henry Flagler, who builds the Ponce de Leon hotel at St. Augustine.'],
      [1895, 'Flagler\'s Florida East Coast reaches Miami the next year.'],
    ],
  },
  'alabama-florida': {
    founders: 'Montgomery and Pensacola men.',
    milestones: [
      [1861, 'Opens from Montgomery to Pensacola, with the Mobile and Great Northern carrying the trade to Mobile.'],
      [1868, 'Taken over as the South and North\'s southern link, and in 1880 by the Louisville and Nashville.'],
    ],
  },
  'alabama-mississippi': {
    founders: 'Selma men.',
    milestones: [
      [1862, 'Opens from Selma to Meridian, in pieces, through the war.'],
      [1868, 'Reorganized as the Selma and Meridian.'],
    ],
  },
  'alabama-chattanooga': {
    founders: 'John C. Stanton and his Boston backers, with Alabama\'s endorsement of sixteen thousand dollars a mile.',
    milestones: [
      [1868, 'Formed from the Wills Valley and the Northeast and Southwest Alabama.'],
      [1871, 'Opens to Meridian and defaults within months, and the state takes it over.'],
      [1877, 'Sold to Emile Erlanger\'s London group as the Alabama Great Southern.'],
    ],
  },
  'south-north-alabama': {
    founders: 'Alabama men led by James Sloss, with the state\'s endorsement and later the Louisville and Nashville\'s money.',
    milestones: [
      [1860, 'Chartered to join the Tennessee valley to the Gulf.'],
      [1871, 'Opens through Birmingham, a town laid out at its crossing with the Alabama and Chattanooga.'],
      [1872, 'Finished with Louisville and Nashville money and leased to it.'],
    ],
  },
  'louisville-nashville': {
    founders: 'Louisville merchants, with the city\'s subscription, with James Guthrie its president from 1860.',
    milestones: [
      [1859, 'Opens from Louisville to Nashville.'],
      [1865, 'Comes out of the war richer than it went in, having carried for the Union armies.'],
      [1871, 'Buys the roads south of Nashville to Decatur and Montgomery.'],
      [1880, 'Reaches New Orleans, Pensacola and Mobile, and Milton Smith becomes its master.'],
      [1902, 'Control passes to the Atlantic Coast Line.'],
    ],
  },
  'louisville-frankfort': {
    founders: 'Louisville men.',
    milestones: [
      [1851, 'Opens from Louisville to Frankfort, to meet the old Lexington and Ohio.'],
      [1869, 'Combined as the Louisville, Cincinnati and Lexington.'],
      [1881, 'Bought by the Louisville and Nashville.'],
    ],
  },
  'nashville-chattanooga': {
    founders: 'Nashville men, with the state\'s credit.',
    milestones: [
      [1854, 'Opens from Nashville to Chattanooga by the Cumberland tunnel.'],
      [1873, 'Becomes the Nashville, Chattanooga and St. Louis.'],
      [1880, 'Its stock is bought by the Louisville and Nashville.'],
    ],
  },
  'nashville-decatur': {
    founders: 'Nashville and Columbia men.',
    milestones: [
      [1860, 'Opens from Nashville to Decatur, as the Tennessee and Alabama.'],
      [1871, 'Leased to the Louisville and Nashville.'],
    ],
  },
  'memphis-charleston': {
    founders: 'Memphis and north Alabama men, to give Memphis a line to the Atlantic.',
    milestones: [
      [1857, 'Opens from Memphis to Stevenson, meeting the Nashville and Chattanooga for the East.'],
      [1862, 'The Confederacy\'s only east-west line across the Mississippi valley, and Corinth is fought over it.'],
      [1877, 'Leased to the East Tennessee, Virginia and Georgia.'],
    ],
  },
  'east-tennessee-virginia': {
    founders: 'East Tennessee men.',
    milestones: [
      [1858, 'Opens from Knoxville to Bristol.'],
      [1869, 'Joined with the East Tennessee and Georgia as the East Tennessee, Virginia and Georgia.'],
    ],
  },
  'east-tennessee-georgia': {
    founders: 'East Tennessee and Georgia men.',
    milestones: [
      [1855, 'Opens from Dalton to Knoxville.'],
      [1869, 'Merged as the East Tennessee, Virginia and Georgia.'],
      [1886, 'Taken into the Richmond Terminal.'],
      [1894, 'Part of the Southern Railway.'],
    ],
  },
  'mobile-ohio': {
    founders: 'Mobile merchants, with the first federal land grant in the South.',
    milestones: [
      [1861, 'Opens from Mobile to Columbus, Kentucky, on the Mississippi opposite Cairo.'],
      [1875, 'Goes into the hands of a receiver.'],
      [1886, 'Extends to St. Louis.'],
    ],
  },
  'southern-mississippi': {
    founders: 'Vicksburg and Jackson men, as the Vicksburg and Jackson.',
    milestones: [
      [1840, 'Opens from Vicksburg to Jackson.'],
      [1861, 'Reaches Meridian.'],
      [1863, 'Wrecked in the Vicksburg campaign and Sherman\'s Meridian raid.'],
      [1889, 'Part of the Alabama and Vicksburg, under the Queen and Crescent.'],
    ],
  },
  'new-orleans-jackson': {
    founders: 'New Orleans men.',
    milestones: [
      [1858, 'Opens from New Orleans to Canton.'],
      [1874, 'Joined with the Mississippi Central as the New Orleans, St. Louis and Chicago.'],
      [1877, 'Taken over by the Illinois Central, which runs through to Chicago in 1882.'],
    ],
  },
  'mississippi-central': {
    founders: 'Mississippi planters and the Illinois Central\'s friends.',
    milestones: [
      [1860, 'Opens from Canton to Grand Junction, Tennessee.'],
      [1874, 'Merged with the New Orleans, Jackson and Great Northern.'],
      [1877, 'Part of the Illinois Central.'],
    ],
  },
  'mississippi-tennessee': {
    founders: 'Memphis men.',
    milestones: [
      [1861, 'Opens from Memphis to Grenada.'],
      [1889, 'Bought by the Illinois Central.'],
    ],
  },
  'new-orleans-opelousas': {
    founders: 'New Orleans men, to reach Texas.',
    milestones: [
      [1857, 'Opens from Algiers, across the river from New Orleans, to Brashear City.'],
      [1869, 'Bought by Charles Morgan, the steamship man, for his Texas line.'],
      [1883, 'Part of the Southern Pacific\'s Sunset Route.'],
    ],
  },
  'memphis-little-rock': {
    founders: 'Memphis and Little Rock men.',
    milestones: [
      [1862, 'Opens from DeValls Bluff on the White River to Little Rock.'],
      [1871, 'Finished across the bottoms from Memphis.'],
      [1887, 'Part of the Choctaw route.'],
    ],
  },
  'southern-pacific-tx': {
    founders: 'Marshall and Shreveport men, under a Texas charter.',
    milestones: [
      [1858, 'Opens from Marshall to the Louisiana line, toward Shreveport.'],
      [1872, 'Bought into Tom Scott\'s Texas and Pacific.'],
      [1881, 'The Texas and Pacific reaches Sierra Blanca and meets the Southern Pacific.'],
    ],
  },
  'galveston-houston': {
    founders: 'Galveston merchants.',
    milestones: [
      [1860, 'Opens from Galveston across the bay bridge to Houston.'],
      [1865, 'Galveston is the last Confederate port to surrender, in June.'],
    ],
  },
  'houston-texas-central': {
    founders: 'Houston merchants led by Paul Bremond and William Rice.',
    milestones: [
      [1856, 'Opens from Houston toward the cotton country.'],
      [1861, 'Reaches Millican.'],
      [1872, 'Reaches Dallas and meets the Katy at Denison the next year.'],
    ],
  },
  'washington-county': {
    founders: 'Brenham planters.',
    milestones: [
      [1860, 'Opens from Hempstead to Brenham.'],
      [1868, 'Bought by the Houston and Texas Central, which extends it to Austin by 1871.'],
    ],
  },
  'texas-new-orleans': {
    founders: 'Houston men, for a line to the Sabine.',
    milestones: [
      [1861, 'Opens from Houston to Orange on the Sabine.'],
      [1865, 'Abandoned east of Beaumont, its rails taken by the Confederate army.'],
      [1876, 'Rebuilt, and in 1881 part of the Southern Pacific.'],
    ],
  },
};
