import type { Baron, City, Consolidation, Gauge, Railroad, RailScenario, Segment } from '../types';
import { SOUTH_TOWNS } from './southTowns';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// Reconstruction: the South, 1865 to 1894.
//
// In May 1865 the armies are giving the Southern railroads back to their
// owners. Sherman's men have heated the rails over bonfires of crossties and
// twisted them round trees from Atlanta to the sea and up through the
// Carolinas; Wilson's cavalry has burned the shops at Selma and Columbus;
// Stoneman has burned the bridges of the Virginia and Tennessee. What engines
// are left are worn out, the cars are falling apart, and the companies'
// treasuries hold Confederate money and Confederate bonds, which are worth
// nothing. The roads the Union army ran (the Louisville and Nashville, the
// Nashville and Chattanooga, the Orange and Alexandria) are in better order,
// and the army has hundreds of engines and thousands of cars it means to sell.
//
// The money to rebuild will come from the North and from London, and from the
// states: the Reconstruction legislatures will vote endorsements by the mile,
// and the Redeemers who follow them will repudiate them. Northern capital will
// buy what the states cannot hold. By 1894 J. P. Morgan is putting the pieces
// together into one Southern Railway, and every road on the map belongs to a
// system or a receiver.
//
// Money is in dollars. People are reckoned for 1865 between the censuses of
// 1860 and 1870. Mileages are close to the lines as they ran. Capital figures
// are approximate, chosen to show each company's size against the others.

const M = 1_000_000;

const cities: City[] = SOUTH_TOWNS;
const at = new Map(cities.map((c) => [c.id, c]));

/** Miles between two towns by a line of the period: the straight distance and an eighth for the curves. */
function miles(a: string, b: string): number {
  const p = at.get(a)!;
  const q = at.get(b)!;
  const r = Math.PI / 180;
  const d = 2 * 3959 * Math.asin(Math.sqrt(Math.sin(((q.lat - p.lat) * r) / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(((q.lon - p.lon) * r) / 2) ** 2));
  return Math.round(d * 1.12);
}
/** A line between towns, in its real mileage where it is known. */
const seg = (from: string, to: string, m?: number, also: Partial<Segment> = {}): Segment => ({ from, to, miles: m ?? miles(from, to), ...also });

/** The five-foot gauge of the South; Virginia and North Carolina laid theirs to the Northern standard. */
const SOUTHERN: Gauge = 'broad';
const NORTHERN: Gauge = 'standard';

const railroads: Railroad[] = [
  // The northern approaches.
  {
    id: 'bo-washington', name: 'Baltimore and Ohio Railroad, Washington Branch', short: 'B&O Washington Branch', gauge: NORTHERN, chartered: 1831,
    control: 'John W. Garrett and the Baltimore and Ohio board', stock: 1.65 * M, bonds: 0, insiders: 0.4, condition: 0.85,
    segments: [seg('baltimore', 'washington', 40)],
    blurb: 'The only railroad into the capital, and the Baltimore and Ohio means to keep it that way. Every passenger from the South to the North changes here, or crosses the Potomac by steamboat.',
  },
  {
    id: 'orange-alexandria', name: 'Orange and Alexandria Railroad', short: 'Orange & Alexandria', gauge: NORTHERN, chartered: 1848,
    control: 'John S. Barbour Jr., president', stock: 3 * M, bonds: 2 * M, insiders: 0.15, condition: 0.47, ruin: 0.15,
    segments: [seg('washington', 'alexandria-va', 7), seg('alexandria-va', 'gordonsville', 88), seg('charlottesville', 'lynchburg', 60)],
    blurb: 'The road the Union army ran for four years, from the Long Bridge to the Rapidan, and so the best kept in Virginia. It reaches Lynchburg over the Virginia Central\'s rails between Gordonsville and Charlottesville.',
  },
  {
    id: 'rfp', name: 'Richmond, Fredericksburg and Potomac Railroad', short: 'Richmond, F. & P.', gauge: NORTHERN, chartered: 1834,
    control: 'Peter V. Daniel Jr., president, and a Richmond board', stock: 1.5 * M, bonds: 0.5 * M, insiders: 0.2, condition: 0.4, ruin: 0.35,
    segments: [seg('richmond-va', 'fredericksburg', 61)],
    blurb: 'The short line north from Richmond, fought over its whole length. It ends at Aquia Creek, where a steamboat takes passengers on to Washington, and nothing but a charter covers the gap to Alexandria.',
  },
  {
    id: 'virginia-central', name: 'Virginia Central Railroad', short: 'Virginia Central', gauge: NORTHERN, chartered: 1836,
    control: 'Edmund Fontaine, president', stock: 3.5 * M, bonds: 2 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('richmond-va', 'gordonsville', 76), seg('gordonsville', 'charlottesville', 21), seg('charlottesville', 'staunton', 39)],
    blurb: 'From Richmond over the Blue Ridge by Crozet\'s tunnels to Staunton, wrecked again and again by Sheridan\'s cavalry. Its friends dream of carrying it on over the Alleghenies to the Ohio, as the Chesapeake and Ohio.',
  },
  {
    id: 'richmond-petersburg', name: 'Richmond and Petersburg Railroad', short: 'Richmond & Petersburg', gauge: NORTHERN, chartered: 1836,
    control: 'A Richmond board', stock: 0.8 * M, bonds: 0.2 * M, insiders: 0.2, condition: 0.4, ruin: 0.3,
    segments: [seg('richmond-va', 'petersburg', 22)],
    blurb: 'Twenty-two miles between the two cities, and the link in the line from the North to the Carolinas. Its bridge over the James was burned in the evacuation.',
  },
  {
    id: 'petersburg-rr', name: 'Petersburg Railroad', short: 'Petersburg', gauge: NORTHERN, chartered: 1830,
    control: 'A Petersburg board', stock: 1.2 * M, bonds: 0.5 * M, insiders: 0.2, condition: 0.38, ruin: 0.4,
    segments: [seg('petersburg', 'weldon', 63)],
    blurb: 'The Weldon road, which Grant spent a summer cutting. It carries the through line south to the Roanoke.',
  },
  {
    id: 'richmond-danville', name: 'Richmond and Danville Railroad', short: 'Richmond & Danville', gauge: NORTHERN, chartered: 1847,
    control: 'A Richmond board', stock: 3 * M, bonds: 1.2 * M, insiders: 0.15, condition: 0.4, ruin: 0.35,
    segments: [seg('richmond-va', 'burkeville', 53), seg('burkeville', 'danville', 88), seg('danville', 'greensboro', 48)],
    blurb: 'The Confederacy\'s last line of supply, and the line Jefferson Davis fled by. With the Piedmont road, built in the war, it reaches the North Carolina Railroad at Greensboro, the core of every Southern system to come.',
  },
  {
    id: 'south-side', name: 'South Side Railroad', short: 'South Side', gauge: SOUTHERN, chartered: 1846,
    control: 'A Petersburg board', stock: 1.5 * M, bonds: 1.5 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('petersburg', 'burkeville', 52), seg('burkeville', 'lynchburg', 71)],
    blurb: 'Lee\'s last railroad, cut at Five Forks a week before Appomattox. It joins Petersburg to Lynchburg, and through Lynchburg to Tennessee.',
  },
  {
    id: 'norfolk-petersburg', name: 'Norfolk and Petersburg Railroad', short: 'Norfolk & Petersburg', gauge: SOUTHERN, chartered: 1851,
    control: 'William Mahone, president', baron: 'mahone', stock: 1.2 * M, bonds: 1 * M, insiders: 0.25, condition: 0.42, ruin: 0.3,
    segments: [seg('norfolk', 'petersburg', 81)],
    blurb: 'Built by Mahone as its engineer, with a roadbed laid on logs straight across the Dismal Swamp. Its president is back from the war a major general, and means to make Norfolk the port of the whole Southwest.',
  },
  {
    id: 'virginia-tennessee', name: 'Virginia and Tennessee Railroad', short: 'Virginia & Tennessee', gauge: SOUTHERN, chartered: 1849,
    control: 'The Commonwealth of Virginia and a Lynchburg board', stock: 4 * M, bonds: 2.5 * M, insiders: 0.55, condition: 0.38, ruin: 0.45,
    segments: [seg('lynchburg', 'big-lick', 55), seg('big-lick', 'wytheville', 79), seg('wytheville', 'bristol', 70)],
    blurb: 'The Great Valley road from Lynchburg to the Tennessee line, the Confederacy\'s link to the West. Stoneman burned its bridges twice in the last winter. The state holds three-fifths of its stock.',
  },
  // North Carolina.
  {
    id: 'raleigh-gaston', name: 'Raleigh and Gaston Railroad', short: 'Raleigh & Gaston', gauge: NORTHERN, chartered: 1835,
    control: 'A Raleigh board', stock: 1.2 * M, bonds: 0.3 * M, insiders: 0.2, condition: 0.47, ruin: 0.15,
    segments: [seg('weldon', 'raleigh', 97)],
    blurb: 'An old road from the capital to the Roanoke, out of the armies\' way for most of the war.',
  },
  {
    id: 'wilmington-weldon', name: 'Wilmington and Weldon Railroad', short: 'Wilmington & Weldon', gauge: NORTHERN, chartered: 1834,
    control: 'R. R. Bridgers, president', stock: 2 * M, bonds: 1 * M, insiders: 0.15, condition: 0.4, ruin: 0.35,
    segments: [seg('wilmington-nc', 'goldsboro', 84), seg('goldsboro', 'weldon', 78)],
    blurb: 'The lifeline of Lee\'s army. Everything the blockade runners brought into Wilmington came north by this road. When it opened in 1840 it was the longest railroad in the world.',
  },
  {
    id: 'north-carolina', name: 'North Carolina Railroad', short: 'North Carolina', gauge: NORTHERN, chartered: 1849,
    control: 'The State of North Carolina, which owns three-quarters of it', stock: 4 * M, bonds: 0.5 * M, insiders: 0.75, condition: 0.45, ruin: 0.15,
    segments: [seg('goldsboro', 'raleigh', 48), seg('raleigh', 'durham', 26), seg('durham', 'greensboro', 55), seg('greensboro', 'salisbury', 49), seg('salisbury', 'charlotte', 44)],
    blurb: 'The state\'s own road across the Piedmont, from Goldsboro to Charlotte. Every party in Raleigh wants its patronage, and every Northern system will want its lease.',
  },
  {
    id: 'atlantic-nc', name: 'Atlantic and North Carolina Railroad', short: 'Atlantic & N.C.', gauge: NORTHERN, chartered: 1852,
    control: 'The State of North Carolina', stock: 1.6 * M, bonds: 0.2 * M, insiders: 0.65, condition: 0.42, ruin: 0.4,
    segments: [seg('goldsboro', 'new-bern', 59), seg('new-bern', 'morehead-city', 36)],
    blurb: 'Governor Morehead\'s road to the sea, built to make Beaufort harbor a great port. Union and Confederate armies held each end of it for three years.',
  },
  {
    id: 'western-nc', name: 'Western North Carolina Railroad', short: 'Western N.C.', gauge: NORTHERN, chartered: 1855,
    control: 'The State of North Carolina', stock: 2 * M, bonds: 0.2 * M, insiders: 0.6, condition: 0.45, ruin: 0.1,
    segments: [seg('salisbury', 'morganton', 76)],
    blurb: 'The state\'s road for the mountains, stopped at Morganton by the war, with the Blue Ridge and Asheville still before it.',
  },
  // South Carolina.
  {
    id: 'wilmington-manchester', name: 'Wilmington and Manchester Railroad', short: 'Wilmington & Manchester', gauge: SOUTHERN, chartered: 1846,
    control: 'A Wilmington board', stock: 2 * M, bonds: 1 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('wilmington-nc', 'florence', 110), seg('florence', 'columbia-sc', 80)],
    blurb: 'Across the pine flats from Wilmington to the South Carolina Railroad near Columbia, burned by Potter\'s raiders in April.',
  },
  {
    id: 'northeastern', name: 'Northeastern Railroad', short: 'Northeastern', gauge: SOUTHERN, chartered: 1851,
    control: 'A Charleston board', stock: 1 * M, bonds: 0.6 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('charleston', 'florence', 102)],
    blurb: 'Charleston\'s road north to Florence and the Wilmington line.',
  },
  {
    id: 'south-carolina-rr', name: 'South Carolina Railroad', short: 'South Carolina', gauge: SOUTHERN, chartered: 1827,
    control: 'A Charleston board, with English bondholders', stock: 6 * M, bonds: 5 * M, insiders: 0.12, condition: 0.33, ruin: 0.6,
    segments: [seg('charleston', 'branchville', 62), seg('branchville', 'aiken', 58), seg('aiken', 'augusta', 17), seg('branchville', 'orangeburg', 17), seg('orangeburg', 'columbia-sc', 51)],
    blurb: 'The oldest steam railroad in the South, Charleston to Hamburg in 1833, and the longest in the world when it opened. Sherman\'s army tore up forty miles of it and burned Columbia at its end.',
  },
  {
    id: 'charlotte-sc', name: 'Charlotte and South Carolina Railroad', short: 'Charlotte & S.C.', gauge: SOUTHERN, chartered: 1846,
    control: 'A Columbia board', stock: 1.5 * M, bonds: 0.8 * M, insiders: 0.15, condition: 0.35, ruin: 0.6,
    segments: [seg('columbia-sc', 'charlotte', 109)],
    blurb: 'Sherman\'s road north out of Columbia, and wrecked by him for most of its length.',
  },
  {
    id: 'greenville-columbia', name: 'Greenville and Columbia Railroad', short: 'Greenville & Columbia', gauge: SOUTHERN, chartered: 1845,
    control: 'An up-country board', stock: 2 * M, bonds: 1 * M, insiders: 0.15, condition: 0.35, ruin: 0.5,
    segments: [seg('columbia-sc', 'greenville-sc', 143)],
    blurb: 'Up the Broad and the Saluda to the mountain foot. Stoneman\'s last raid burned its bridges in May.',
  },
  {
    id: 'charleston-savannah', name: 'Charleston and Savannah Railroad', short: 'Charleston & Savannah', gauge: SOUTHERN, chartered: 1854,
    control: 'A Charleston board', stock: 1.5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.3, ruin: 0.8,
    segments: [seg('charleston', 'savannah', 104)],
    blurb: 'The coast road through the rice country, fought over for three years and torn up by Sherman. Hardly a bridge stands on it.',
  },
  // Georgia.
  {
    id: 'georgia-rr', name: 'Georgia Railroad and Banking Company', short: 'Georgia', gauge: SOUTHERN, chartered: 1833,
    control: 'John P. King, president, and an Augusta board', stock: 4.2 * M, bonds: 1 * M, insiders: 0.15, condition: 0.35, ruin: 0.45,
    segments: [seg('augusta', 'athens-ga', 110), seg('augusta', 'atlanta', 171)],
    blurb: 'A railroad that is also a bank, and paid dividends through the war. Sherman tore up sixty miles of it east of Atlanta, but its bank\'s notes still pass in Augusta.',
  },
  {
    id: 'central-georgia', name: 'Central Railroad and Banking Company of Georgia', short: 'Central of Georgia', gauge: SOUTHERN, chartered: 1833,
    control: 'William M. Wadley and a Savannah board', stock: 5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.33, ruin: 0.6,
    segments: [seg('savannah', 'millen', 79), seg('millen', 'macon', 112), seg('millen', 'augusta', 53)],
    blurb: 'Savannah\'s road to the interior, and the March to the Sea marched down it. Of its 191 miles, Sherman left perhaps thirty fit to run on.',
  },
  {
    id: 'macon-western', name: 'Macon and Western Railroad', short: 'Macon & Western', gauge: SOUTHERN, chartered: 1833,
    control: 'A Macon board', stock: 1.5 * M, bonds: 0.3 * M, insiders: 0.15, condition: 0.35, ruin: 0.4,
    segments: [seg('macon', 'griffin', 58), seg('griffin', 'atlanta', 43)],
    blurb: 'Atlanta\'s road south to Macon and the Central. Hood\'s army fought for it at Jonesboro and lost Atlanta when it fell.',
  },
  {
    id: 'southwestern-ga', name: 'South Western Railroad of Georgia', short: 'South Western', gauge: SOUTHERN, chartered: 1845,
    control: 'A Macon board, close to the Central', stock: 3 * M, bonds: 0.5 * M, insiders: 0.15, condition: 0.53, ruin: 0.05,
    segments: [seg('macon', 'americus', 71), seg('americus', 'albany-ga', 35), seg('macon', 'columbus-ga', 100)],
    blurb: 'Into the plantation country of southwest Georgia, which the armies never reached, worn out, but whole, and earning.',
  },
  {
    id: 'western-atlantic', name: 'Western and Atlantic Railroad', short: 'Western & Atlantic', gauge: SOUTHERN, chartered: 1836,
    control: 'The State of Georgia', stock: 4 * M, bonds: 0, insiders: 0.9, condition: 0.35, ruin: 0.35,
    segments: [seg('atlanta', 'marietta', 20), seg('marietta', 'cartersville', 27), seg('cartersville', 'dalton', 52), seg('dalton', 'chattanooga', 39)],
    blurb: 'The state road from Atlanta to Chattanooga, for which Atlanta was founded. Sherman\'s supply line all the way down, then torn up behind him. Whoever leases it from the state holds the gate between the Northwest and the Atlantic.',
  },
  {
    id: 'atlanta-west-point', name: 'Atlanta and West Point Railroad', short: 'Atlanta & West Point', gauge: SOUTHERN, chartered: 1847,
    control: 'An Atlanta board, close to the Georgia Railroad', stock: 1.2 * M, bonds: 0.2 * M, insiders: 0.2, condition: 0.35, ruin: 0.4,
    segments: [seg('atlanta', 'west-point', 87)],
    blurb: 'Atlanta\'s road southwest to the Alabama line, wrecked by Sherman\'s cavalry before the city fell.',
  },
  {
    id: 'montgomery-west-point', name: 'Montgomery and West Point Railroad', short: 'Montgomery & West Point', gauge: SOUTHERN, chartered: 1834,
    control: 'A Montgomery board', stock: 1.5 * M, bonds: 0.5 * M, insiders: 0.15, condition: 0.35, ruin: 0.5,
    segments: [seg('west-point', 'opelika', 22), seg('opelika', 'montgomery', 66), seg('opelika', 'columbus-ga', 29)],
    blurb: 'The link from Georgia to the Alabama River, hit by Rousseau\'s raid in 1864 and finished off by Wilson\'s in April.',
  },
  {
    id: 'atlantic-gulf', name: 'Atlantic and Gulf Railroad', short: 'Atlantic & Gulf', gauge: SOUTHERN, chartered: 1856,
    control: 'A Savannah board', stock: 2.5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.4, ruin: 0.35,
    segments: [seg('savannah', 'jesup', 57), seg('jesup', 'waycross', 37), seg('waycross', 'valdosta', 60), seg('valdosta', 'thomasville', 45)],
    blurb: 'Savannah\'s road west through the pine barrens toward the Gulf, with the Florida line beyond it. The war stopped it at Thomasville.',
  },
  {
    id: 'brunswick-albany', name: 'Brunswick and Albany Railroad', short: 'Brunswick & Albany', gauge: SOUTHERN, chartered: 1856,
    control: 'A charter and a few miles of rusting grade', stock: 1 * M, bonds: 0, insiders: 0.3, condition: 0.6,
    segments: [],
    blurb: 'A charter to join the harbor at Brunswick to the cotton country of southwest Georgia. Its rails were taken up in the war to mend other roads.',
  },
  // Florida.
  {
    id: 'florida-rr', name: 'Florida Railroad', short: 'Florida', gauge: SOUTHERN, chartered: 1853,
    control: 'David Levy Yulee, president', stock: 2.5 * M, bonds: 3 * M, insiders: 0.25, condition: 0.35, ruin: 0.6,
    segments: [seg('fernandina', 'gainesville-fl', 95), seg('gainesville-fl', 'cedar-key', 60)],
    blurb: 'Senator Yulee\'s road across the peninsula from the Atlantic to the Gulf, finished in 1861 just in time for the blockade. The Confederate army took its rails for other roads, and Yulee is in a federal prison.',
  },
  {
    id: 'florida-atlantic-gulf', name: 'Florida, Atlantic and Gulf Central Railroad', short: 'Florida Central', gauge: SOUTHERN, chartered: 1855,
    control: 'A Jacksonville board', stock: 1 * M, bonds: 0.6 * M, insiders: 0.15, condition: 0.38, ruin: 0.3,
    segments: [seg('jacksonville', 'lake-city', 59)],
    blurb: 'Jacksonville\'s road west to Lake City, fought along at Olustee in 1864.',
  },
  {
    id: 'pensacola-georgia', name: 'Pensacola and Georgia Railroad', short: 'Pensacola & Georgia', gauge: SOUTHERN, chartered: 1853,
    control: 'A Tallahassee board', stock: 1.5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.4, ruin: 0.25,
    segments: [seg('lake-city', 'tallahassee', 107)],
    blurb: 'Meant to run from the Atlantic road to Pensacola. It reached Tallahassee and the cotton plantations of Middle Florida, and stopped.',
  },
  {
    id: 'jacksonville-st-augustine', name: 'Jacksonville and St. Augustine Railroad', short: 'Jacksonville & St. Augustine', gauge: SOUTHERN, chartered: 1859,
    control: 'A charter on paper', stock: 0.3 * M, bonds: 0, insiders: 0.3, condition: 0.6,
    segments: [],
    blurb: 'A charter for a road from the St. Johns to the old Spanish town, which nobody has found the money to build.',
  },
  // Alabama.
  {
    id: 'alabama-florida', name: 'Alabama and Florida Railroad', short: 'Alabama & Florida', gauge: SOUTHERN, chartered: 1853,
    control: 'A Montgomery board, with the Mobile and Great Northern', stock: 2 * M, bonds: 1.5 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('montgomery', 'mobile', 180)],
    blurb: 'Montgomery\'s road south through the pines to Tensas Landing, where a steamer crosses the delta to Mobile. Union troops tore up its lower end in the spring.',
  },
  {
    id: 'alabama-mississippi', name: 'Alabama and Mississippi Rivers Railroad', short: 'Alabama & Miss. Rivers', gauge: SOUTHERN, chartered: 1852,
    control: 'A Selma board', stock: 1.5 * M, bonds: 0.8 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('selma', 'demopolis', 50), seg('demopolis', 'meridian', 57)],
    blurb: 'Selma\'s road west across the Black Belt to Meridian and the Mobile and Ohio.',
  },
  {
    id: 'alabama-chattanooga', name: 'Alabama and Chattanooga Railroad', short: 'Alabama & Chattanooga', gauge: SOUTHERN, chartered: 1852,
    control: 'The Wills Valley and North East and South West companies, with a few miles graded', stock: 2 * M, bonds: 0, insiders: 0.3, condition: 0.6,
    segments: [],
    blurb: 'Two charters for a road down the valleys from Chattanooga across the Alabama mineral country to Meridian. It wants money, and an endorsement from the state.',
  },
  {
    id: 'south-north-alabama', name: 'South and North Alabama Railroad', short: 'South & North Alabama', gauge: SOUTHERN, chartered: 1853,
    control: 'A Montgomery board', stock: 1 * M, bonds: 0, insiders: 0.3, condition: 0.6,
    segments: [],
    blurb: 'A charter to join Montgomery to the Tennessee River at Decatur straight through the iron and coal of Jones Valley. A few miles graded before the war.',
  },
  // Tennessee and Kentucky.
  {
    id: 'louisville-nashville', name: 'Louisville and Nashville Railroad', short: 'Louisville & Nashville', gauge: SOUTHERN, chartered: 1850,
    control: 'James Guthrie, president', baron: 'guthrie', stock: 8 * M, bonds: 6 * M, insiders: 0.2, condition: 0.6, ruin: 0,
    segments: [seg('louisville', 'elizabethtown', 43), seg('elizabethtown', 'bowling-green', 71), seg('bowling-green', 'gallatin', 55), seg('gallatin', 'nashville', 26), seg('bowling-green', 'clarksville', 60)],
    blurb: 'The Union army\'s road to the South, raided by Morgan and rebuilt each time at the government\'s expense, and paid handsomely for every soldier and every barrel of pork it carried. It comes out of the war rich, in order, and hungry.',
  },
  {
    id: 'louisville-frankfort', name: 'Louisville and Frankfort Railroad', short: 'Louisville & Frankfort', gauge: SOUTHERN, chartered: 1847,
    control: 'A Louisville board, with the Lexington road', stock: 1.5 * M, bonds: 0.5 * M, insiders: 0.15, condition: 0.55, ruin: 0,
    segments: [seg('louisville', 'frankfort', 65), seg('frankfort', 'lexington-ky', 29)],
    blurb: 'Louisville\'s road to the capital and the Bluegrass, worked with the Lexington and Frankfort.',
  },
  {
    id: 'nashville-chattanooga', name: 'Nashville and Chattanooga Railroad', short: 'Nashville & Chattanooga', gauge: SOUTHERN, chartered: 1845,
    control: 'Vernon K. Stevenson\'s old board', stock: 2.5 * M, bonds: 1.3 * M, insiders: 0.15, condition: 0.5, ruin: 0.05,
    segments: [seg('nashville', 'murfreesboro', 32), seg('murfreesboro', 'stevenson', 81), seg('stevenson', 'chattanooga', 38)],
    blurb: 'The Union army ran it for three years as the supply line to Chattanooga and Atlanta, and is handing it back in better order than it took it, with a bill for the repairs.',
  },
  {
    id: 'nashville-decatur', name: 'Nashville and Decatur Railroad', short: 'Nashville & Decatur', gauge: SOUTHERN, chartered: 1852,
    control: 'A Nashville board', stock: 2 * M, bonds: 1 * M, insiders: 0.15, condition: 0.4, ruin: 0.4,
    segments: [seg('nashville', 'columbia-tn', 45), seg('columbia-tn', 'decatur', 75)],
    blurb: 'The Tennessee and Alabama and the Central Southern, run as one road south from Nashville to the Tennessee River. Hood\'s army wrecked it marching north to Nashville.',
  },
  {
    id: 'memphis-charleston', name: 'Memphis and Charleston Railroad', short: 'Memphis & Charleston', gauge: SOUTHERN, chartered: 1846,
    control: 'Sam Tate, president, and a Memphis board', stock: 5 * M, bonds: 3 * M, insiders: 0.15, condition: 0.35, ruin: 0.5,
    segments: [seg('memphis', 'grand-junction', 52), seg('grand-junction', 'corinth', 41), seg('corinth', 'tuscumbia', 50), seg('tuscumbia', 'decatur', 44), seg('decatur', 'huntsville', 24), seg('huntsville', 'stevenson', 61)],
    blurb: 'The backbone of the Confederacy, the Confederate Secretary of War called it, the only line from the Mississippi to the Atlantic. Fought along for its whole length for three years.',
  },
  {
    id: 'east-tennessee-virginia', name: 'East Tennessee and Virginia Railroad', short: 'East Tenn. & Virginia', gauge: SOUTHERN, chartered: 1849,
    control: 'A Knoxville board', stock: 2 * M, bonds: 1.2 * M, insiders: 0.15, condition: 0.4, ruin: 0.35,
    segments: [seg('knoxville', 'greeneville', 74), seg('greeneville', 'bristol', 56)],
    blurb: 'Up the Great Valley from Knoxville to the Virginia line, where it meets the Virginia and Tennessee. Burned by Unionist bridge-burners in 1861 and by both armies since.',
  },
  {
    id: 'east-tennessee-georgia', name: 'East Tennessee and Georgia Railroad', short: 'East Tenn. & Georgia', gauge: SOUTHERN, chartered: 1848,
    control: 'A Knoxville board', stock: 2.5 * M, bonds: 1.5 * M, insiders: 0.15, condition: 0.4, ruin: 0.3,
    segments: [seg('knoxville', 'cleveland-tn', 81), seg('cleveland-tn', 'dalton', 30), seg('cleveland-tn', 'chattanooga', 29)],
    blurb: 'Down the valley from Knoxville to Dalton and Chattanooga, the other half of the line from Virginia to Georgia.',
  },
  // Mississippi and the river.
  {
    id: 'mobile-ohio', name: 'Mobile and Ohio Railroad', short: 'Mobile & Ohio', gauge: SOUTHERN, chartered: 1848,
    control: 'Milton Brown, president, and a Mobile board', stock: 5 * M, bonds: 6 * M, insiders: 0.15, condition: 0.38, ruin: 0.45,
    segments: [seg('mobile', 'meridian', 135), seg('meridian', 'columbus-ms', 90), seg('columbus-ms', 'corinth', 110), seg('corinth', 'jackson-tn', 60), seg('jackson-tn', 'columbus-ky', 100)],
    blurb: 'Mobile\'s land-grant road north to the Ohio, finished in 1861 and fought over ever since. Forrest\'s men and the Union cavalry took turns burning its bridges. It ends at Columbus, twenty miles short of the Ohio.',
  },
  {
    id: 'southern-mississippi', name: 'Southern Railroad of Mississippi', short: 'Southern of Mississippi', gauge: SOUTHERN, chartered: 1846,
    control: 'A Vicksburg board', stock: 2 * M, bonds: 1.5 * M, insiders: 0.15, condition: 0.33, ruin: 0.6,
    segments: [seg('vicksburg', 'jackson-ms', 45), seg('jackson-ms', 'meridian', 95)],
    blurb: 'Vicksburg\'s road east, which Sherman took apart in his Meridian march with ten thousand men and orders to leave nothing.',
  },
  {
    id: 'new-orleans-jackson', name: 'New Orleans, Jackson and Great Northern Railroad', short: 'New Orleans, J. & G.N.', gauge: SOUTHERN, chartered: 1852,
    control: 'A New Orleans board', stock: 4 * M, bonds: 3 * M, insiders: 0.15, condition: 0.38, ruin: 0.4,
    segments: [seg('new-orleans', 'brookhaven', 128), seg('brookhaven', 'jackson-ms', 55), seg('jackson-ms', 'canton-ms', 24)],
    blurb: 'New Orleans\'s road north, around the lake and up through the piney woods to Canton. With the Mississippi Central it will make the line to the Ohio.',
  },
  {
    id: 'mississippi-central', name: 'Mississippi Central Railroad', short: 'Mississippi Central', gauge: SOUTHERN, chartered: 1852,
    control: 'A Holly Springs board', stock: 3 * M, bonds: 3 * M, insiders: 0.15, condition: 0.35, ruin: 0.5,
    segments: [seg('canton-ms', 'grenada', 80), seg('grenada', 'holly-springs', 70), seg('holly-springs', 'grand-junction', 25), seg('grand-junction', 'jackson-tn', 50)],
    blurb: 'Grant\'s line south in the winter of 1862, and the scene of Van Dorn\'s raid. Run by whichever army held it.',
  },
  {
    id: 'mississippi-tennessee', name: 'Mississippi and Tennessee Railroad', short: 'Mississippi & Tennessee', gauge: SOUTHERN, chartered: 1852,
    control: 'A Memphis board', stock: 1.5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.4, ruin: 0.3,
    segments: [seg('memphis', 'grenada', 100)],
    blurb: 'Memphis\'s road south to Grenada and the Mississippi Central.',
  },
  // West of the river.
  {
    id: 'new-orleans-opelousas', name: 'New Orleans, Opelousas and Great Western Railroad', short: 'New Orleans, O. & G.W.', gauge: SOUTHERN, chartered: 1852,
    control: 'A New Orleans board', stock: 3 * M, bonds: 2 * M, insiders: 0.15, condition: 0.42, ruin: 0.3,
    segments: [seg('new-orleans', 'brashear', 80)],
    blurb: 'Out of Algiers through the sugar parishes to Berwick Bay, run by the Union army since 1862. Meant for Texas, its Opelousas end was never built.',
  },
  {
    id: 'memphis-little-rock', name: 'Memphis and Little Rock Railroad', short: 'Memphis & Little Rock', gauge: SOUTHERN, chartered: 1853,
    control: 'A Memphis and Little Rock board', stock: 1.5 * M, bonds: 1 * M, insiders: 0.15, condition: 0.45, ruin: 0.2,
    segments: [seg('devalls-bluff', 'little-rock', 49)],
    blurb: 'Two pieces with a swamp between, from Hopefield opposite Memphis to the St. Francis, and from DeValls Bluff on the White River to Little Rock. Passengers go between by steamboat.',
  },
  {
    id: 'southern-pacific-tx', name: 'Southern Pacific Railroad', short: 'Southern Pacific (Texas)', gauge: SOUTHERN, chartered: 1856,
    control: 'A Marshall board', stock: 1 * M, bonds: 0.5 * M, insiders: 0.2, condition: 0.4, ruin: 0.3,
    segments: [seg('marshall', 'shreveport', 40)],
    blurb: 'Chartered to build to the Pacific along the thirty-second parallel. It has built forty miles, and the Confederate army has taken some of those.',
  },
  {
    id: 'galveston-houston', name: 'Galveston, Houston and Henderson Railroad', short: 'Galveston, H. & H.', gauge: SOUTHERN, chartered: 1853,
    control: 'A Galveston board', stock: 1 * M, bonds: 0.5 * M, insiders: 0.15, condition: 0.4, ruin: 0.25,
    segments: [seg('galveston', 'houston', 50)],
    blurb: 'The island\'s road to Houston, over two miles of trestle across the bay that the Confederates planked for their guns.',
  },
  {
    id: 'houston-texas-central', name: 'Houston and Texas Central Railway', short: 'Houston & Texas Central', gauge: SOUTHERN, chartered: 1848,
    control: 'William Marsh Rice and a Houston board', stock: 2 * M, bonds: 1 * M, insiders: 0.2, condition: 0.42, ruin: 0.1,
    segments: [seg('houston', 'hempstead', 50), seg('hempstead', 'millican', 30)],
    blurb: 'North from Houston into the cotton country of the Brazos, with a land grant of sixteen sections a mile from the state. It stopped at Millican in 1860.',
  },
  {
    id: 'washington-county', name: 'Washington County Railroad', short: 'Washington County', gauge: SOUTHERN, chartered: 1856,
    control: 'A Brenham board', stock: 0.3 * M, bonds: 0, insiders: 0.3, condition: 0.4, ruin: 0.2,
    segments: [seg('hempstead', 'brenham', 21)],
    blurb: 'Brenham\'s twenty-one miles to the Central at Hempstead, built by the county\'s planters.',
  },
  {
    id: 'texas-new-orleans', name: 'Texas and New Orleans Railroad', short: 'Texas & New Orleans', gauge: SOUTHERN, chartered: 1856,
    control: 'A Houston board, with nothing in the treasury', stock: 1 * M, bonds: 0.6 * M, insiders: 0.15, condition: 0.3, ruin: 0.85,
    segments: [seg('houston', 'beaumont', 85)],
    blurb: 'Meant for the Sabine and New Orleans. The Confederate army ran it into the ground and took up its rails, and what is left is a grade through the marsh.',
  },
];

const barons: Baron[] = [
  // The men you may play from the first day.
  {
    id: 'mahone', name: 'William Mahone', born: 1826, color: '#7a1f2b', cash: 250_000,
    blurb: 'A small, sharp Virginian, an engineer who built the Norfolk and Petersburg before the war and the Hero of the Crater in it. Back from Appomattox a major general, he means to join the three roads from Norfolk to Bristol into one line to the Mississippi.',
    takesOver: [
      { railroad: 'south-side', from: 'board', year: 1866, month: 1, text: 'The South Side\'s stockholders elect William Mahone their president. He already runs the Norfolk and Petersburg, and means to have the Virginia and Tennessee next.' },
      { railroad: 'virginia-tennessee', from: 'board', year: 1867, month: 3, text: 'With the state\'s votes, William Mahone is elected president of the Virginia and Tennessee. One man now runs the line from Norfolk to Bristol.' },
    ],
    leaves: 1881, leavesMonth: 2,
    leavesText: 'The Atlantic, Mississippi and Ohio\'s bondholders take it out of William Mahone\'s hands. The Philadelphia men will call it the Norfolk and Western, and Mahone goes to the Senate.',
    aims: { aggression: 0.5, raiding: 0.7, building: 0.4, pooling: 0.4, targets: ['south-side', 'virginia-tennessee', 'east-tennessee-virginia'], summary: 'Joins the roads from Norfolk to Bristol into one, and fights the Baltimore and Northern men for the trade of the Southwest.' },
  },
  {
    id: 'guthrie', name: 'James Guthrie', born: 1792, color: '#1f4f7a', cash: 800_000,
    blurb: 'A Louisville lawyer and banker, Pierce\'s Secretary of the Treasury and president of the Louisville and Nashville, which he kept running for the Union through the war. Old, Unionist and rich, he means his road to have the South.',
    leaves: 1868, leavesMonth: 6,
    leavesText: 'James Guthrie, too ill to go on, gives up the presidency of the Louisville and Nashville. Albert Fink, its engineer, runs the road for the board.',
    aims: { aggression: 0.6, raiding: 0.6, building: 0.4, pooling: 0.5, targets: ['nashville-decatur', 'louisville-frankfort', 'memphis-charleston'], summary: 'Pushes the Louisville and Nashville south toward the Gulf, buying every road that will carry it there.' },
  },
  // Those who come later.
  {
    id: 'kimball', name: 'Hannibal I. Kimball', born: 1832, arrives: 1867, arrivesMonth: 6, color: '#b07d1a', cash: 400_000,
    blurb: 'A Maine carriage maker who sold Pullman\'s cars in Chicago. He builds hotels, opera houses and railroads in Atlanta on endorsed bonds, and the legislature loves him.',
    arrivesText: 'Hannibal Kimball, a Maine man who sold Pullman cars, comes to Atlanta with Northern money and a manner that charms legislatures.',
    takesOver: { railroad: 'brunswick-albany', from: 'board', year: 1869, month: 3, text: 'Hannibal Kimball takes the Brunswick and Albany in hand. He means to have Georgia\'s endorsement at fifteen thousand dollars a mile, and has New York bankers ready to sell the bonds.' },
    leaves: 1871, leavesMonth: 10,
    leavesText: 'Hannibal Kimball leaves Georgia by night as the legislature\'s committee goes through his accounts. The Brunswick and Albany\'s bonds are found to have been endorsed twice.',
    aims: { aggression: 0.3, raiding: 0.5, building: 0.9, pooling: 0.3, targets: ['brunswick-albany'], plans: [['brunswick-albany', 'brunswick', 'jesup'], ['brunswick-albany', 'jesup', 'waycross'], ['brunswick-albany', 'waycross', 'albany-ga']], summary: 'Builds on endorsed bonds, as fast as the state will sign them, and is never quite where the money went.' },
  },
  {
    id: 'swepson', name: 'George W. Swepson', born: 1819, arrives: 1868, arrivesMonth: 1, color: '#6b6b2a', cash: 300_000,
    blurb: 'A Haw River mill owner and banker who knows every member of the North Carolina legislature, Republican or Conservative, and what each of them owes.',
    arrivesText: 'George Swepson, a Haw River mill owner and banker, takes up the Western North Carolina, which the new legislature is about to give a great many bonds.',
    takesOver: { railroad: 'western-nc', from: 'board', year: 1868, month: 9, text: 'George Swepson is elected president of the Western North Carolina, and takes rooms in Raleigh to see the members about its bonds.' },
    leaves: 1870, leavesMonth: 8,
    leavesText: 'George Swepson goes home to Alamance County. The state bonds he sold for the Western North Carolina went to Florida railroads and the Raleigh lobby, and the mountain line is not much longer.',
    aims: { aggression: 0.2, raiding: 0.4, building: 0.5, pooling: 0.3, plans: [['western-nc', 'morganton', 'asheville']], summary: 'Sells North Carolina\'s railroad bonds and spends the money where it will do him most good.' },
  },
  {
    id: 'littlefield', name: 'Milton S. Littlefield', born: 1830, arrives: 1868, arrivesMonth: 3, color: '#2a6b62', cash: 350_000,
    blurb: 'A Union brigadier from Illinois who came south with the army and stayed. He has a pleasant manner, a suite at the Yarborough House in Raleigh, and a gift for spending other people\'s bonds.',
    arrivesText: 'General Milton Littlefield, who raised a regiment of freedmen in the war, opens a bar in the capitol at Raleigh, where the members drink free.',
    takesOver: { railroad: 'pensacola-georgia', from: 'board', year: 1869, month: 6, text: 'Milton Littlefield, with Swepson\'s North Carolina money, buys the Pensacola and Georgia and the Florida Central, and means to run them on to Mobile.' },
    leaves: 1872, leavesMonth: 2,
    leavesText: 'Milton Littlefield is indicted in North Carolina and in Florida, and leaves for the North. The Prince of Carpetbaggers, the papers call him.',
    aims: { aggression: 0.3, raiding: 0.6, building: 0.5, pooling: 0.3, targets: ['pensacola-georgia', 'florida-atlantic-gulf'], plans: [['pensacola-georgia', 'tallahassee', 'pensacola']], summary: 'Buys votes for state bonds in one state and spends them on railroads in another.' },
  },
  {
    id: 'stanton', name: 'John C. Stanton', born: 1825, arrives: 1868, arrivesMonth: 6, color: '#8a4b1c', cash: 500_000,
    blurb: 'A Boston promoter who, with his brother, sells the Alabama and Chattanooga\'s endorsed bonds in New York and London faster than the line can be graded.',
    arrivesText: 'John C. Stanton of Boston, with his brother Daniel and Boston money, takes up the Alabama and Chattanooga and the endorsement Alabama gives at sixteen thousand dollars a mile.',
    takesOver: { railroad: 'alabama-chattanooga', from: 'board', year: 1868, month: 9, text: 'The Stantons take the Alabama and Chattanooga, and go to Montgomery for the sixteen thousand dollars a mile that Alabama\'s law allows.' },
    leaves: 1871, leavesMonth: 6,
    leavesText: 'The Alabama and Chattanooga defaults on its bonds, and the state takes possession. John Stanton departs for Boston with what is left.',
    aims: { aggression: 0.4, raiding: 0.3, building: 1, pooling: 0.3, plans: [['alabama-chattanooga', 'chattanooga', 'gadsden'], ['alabama-chattanooga', 'gadsden', 'birmingham'], ['alabama-chattanooga', 'birmingham', 'tuscaloosa'], ['alabama-chattanooga', 'tuscaloosa', 'meridian']], summary: 'Builds the Alabama and Chattanooga on the state\'s credit across the mineral country, and lets the state worry about the interest.' },
  },
  {
    id: 'sloss', name: 'James W. Sloss', born: 1820, arrives: 1867, arrivesMonth: 1, color: '#4a4a4a', cash: 300_000,
    blurb: 'An Alabama merchant and planter who has seen the red ore and coal of Jones Valley and means to bring a railroad to them.',
    arrivesText: 'James Sloss, a north Alabama merchant who knows where the iron is, takes up the Nashville and Decatur.',
    takesOver: { railroad: 'nashville-decatur', from: 'board', year: 1867, month: 1, text: 'James Sloss is elected president of the Nashville and Decatur, and means to carry it south through Jones Valley to Montgomery.' },
    leaves: 1886, leavesMonth: 4,
    leavesText: 'James Sloss sells his furnaces at Birmingham and retires.',
    aims: { aggression: 0.3, raiding: 0.3, building: 0.8, pooling: 0.6, targets: ['south-north-alabama'], plans: [['south-north-alabama', 'decatur', 'birmingham'], ['south-north-alabama', 'birmingham', 'montgomery']], summary: 'Builds through Jones Valley to the iron, with the Louisville and Nashville\'s money if he can get it.' },
  },
  {
    id: 'huntington', name: 'Collis P. Huntington', born: 1821, arrives: 1869, arrivesMonth: 3, color: '#5d3a8f', cash: 3_000_000,
    blurb: 'The California hardware man of the Central Pacific, with a fortune made in the West and an eye for a road from the Chesapeake to the Ohio that no one else will finish.',
    arrivesText: 'Collis Huntington, his Central Pacific finished, comes East looking for a road from the Atlantic to the Ohio.',
    takesOver: { railroad: 'virginia-central', from: 'board', year: 1869, month: 11, text: 'Collis Huntington takes the Chesapeake and Ohio, the old Virginia Central, and undertakes to carry it over the Alleghenies to the Ohio.' },
    aims: { aggression: 0.6, raiding: 0.6, building: 0.9, pooling: 0.4, targets: ['louisville-frankfort', 'mississippi-tennessee'], plans: [['virginia-central', 'staunton', 'charleston-wv'], ['virginia-central', 'charleston-wv', 'huntington'], ['virginia-central', 'richmond-va', 'newport-news']], summary: 'Carries the Chesapeake and Ohio from tidewater to the Ohio, and then means a line of his own from Newport News to the Pacific.' },
  },
  {
    id: 'joe-brown', name: 'Joseph E. Brown', born: 1821, arrives: 1870, arrivesMonth: 6, color: '#3c6e2f', cash: 400_000,
    blurb: 'Georgia\'s war governor, a Republican since the surrender, and chief justice of its court. He knows the state\'s own road better than anyone, and knows who will vote to lease it.',
    arrivesText: 'Joseph E. Brown, Georgia\'s war governor and now a Republican, gathers a company to lease the state road.',
    takesOver: { railroad: 'western-atlantic', from: 'board', year: 1870, month: 12, text: 'The State of Georgia leases the Western and Atlantic for twenty years at twenty-five thousand dollars a month to a company headed by Joseph E. Brown. Its lessees include half the politicians in Georgia.' },
    leaves: 1890, leavesMonth: 12,
    leavesText: 'The Western and Atlantic lease runs out, and the state leases its road to the Nashville, Chattanooga and St. Louis. Joseph E. Brown keeps his Senate seat and his coal mines.',
    aims: { aggression: 0.2, raiding: 0.1, building: 0.2, pooling: 0.7, targets: ['western-atlantic'], summary: 'Holds the state road and collects the toll on every car between Chattanooga and Atlanta.' },
  },
  {
    id: 'thomson', name: 'J. Edgar Thomson', born: 1808, arrives: 1871, arrivesMonth: 3, color: '#2f2f6b', cash: 800_000, heir: 'scott',
    blurb: 'President of the Pennsylvania Railroad. His Southern Railway Security Company buys control of Southern roads quietly, as an investment of the Pennsylvania\'s friends.',
    arrivesText: 'J. Edgar Thomson of the Pennsylvania Railroad lends his name and his company\'s friends to a holding company for the Southern roads.',
    leaves: 1874, leavesMonth: 5,
    leavesText: 'J. Edgar Thomson dies at Philadelphia. His holdings in the Southern Railway Security Company pass to Tom Scott.',
    aims: { aggression: 0.3, raiding: 0.2, building: 0.2, pooling: 0.7, summary: 'Stands behind the Security Company, which buys the roads from Washington to Atlanta for the Pennsylvania\'s friends.' },
  },
  {
    id: 'scott', name: 'Thomas A. Scott', born: 1823, arrives: 1871, arrivesMonth: 3, color: '#1c4a52', cash: 1_500_000,
    blurb: 'Vice-president of the Pennsylvania and Thomson\'s right hand. He means to run a road from the Atlantic to San Diego along the thirty-second parallel, and has friends in Congress to grant it.',
    arrivesText: 'Tom Scott of the Pennsylvania comes south, for the new Security Company and for himself, and takes up a charter for a Texas and Pacific.',
    takesOver: { railroad: 'southern-pacific-tx', from: 'board', year: 1872, month: 3, text: 'Tom Scott\'s Texas and Pacific takes in the Southern Pacific of Texas. He means to build to San Diego on a federal subsidy.' },
    leaves: 1880, leavesMonth: 6,
    leavesText: 'Tom Scott, worn out and his subsidy bill dead in Congress, sells the Texas and Pacific to Jay Gould.',
    aims: { aggression: 0.5, raiding: 0.3, building: 0.7, pooling: 0.6, targets: ['texas-new-orleans', 'houston-texas-central'], plans: [['southern-pacific-tx', 'marshall', 'dallas'], ['southern-pacific-tx', 'dallas', 'fort-worth'], ['southern-pacific-tx', 'marshall', 'texarkana']], summary: 'Runs the Security Company, and builds the Texas and Pacific west on the government\'s credit.' },
  },
  {
    id: 'plant', name: 'Henry B. Plant', born: 1819, arrives: 1879, arrivesMonth: 11, color: '#3a7a3a', cash: 2_000_000,
    blurb: 'A Connecticut express man who ran the Southern Express through the war and bought ruined Georgia roads at the sales after it. Patient, and in no hurry to be noticed.',
    arrivesText: 'Henry Plant, who ran the Southern Express through the war, buys the Atlantic and Gulf at its foreclosure sale.',
    takesOver: { railroad: 'atlantic-gulf', from: 'board', year: 1879, month: 11, text: 'Henry Plant buys the Atlantic and Gulf at auction and reorganizes it as the Savannah, Florida and Western. He means to carry it into Florida.' },
    aims: { aggression: 0.3, raiding: 0.5, building: 0.9, pooling: 0.6, targets: ['florida-rr', 'florida-atlantic-gulf'], plans: [['atlantic-gulf', 'waycross', 'jacksonville'], ['atlantic-gulf', 'jacksonville', 'palatka'], ['atlantic-gulf', 'palatka', 'sanford'], ['atlantic-gulf', 'sanford', 'orlando'], ['atlantic-gulf', 'orlando', 'tampa']], summary: 'Builds a system into Florida, with hotels and steamers at the end of it.' },
  },
  {
    id: 'milton-smith', name: 'Milton H. Smith', born: 1836, arrives: 1882, arrivesMonth: 1, color: '#1f4f7a', cash: 600_000,
    blurb: 'The Louisville and Nashville\'s freight man since the war, now its vice-president. He thinks a railroad should own its country, and the coal and iron of north Alabama above all.',
    arrivesText: 'Milton Smith, the Louisville and Nashville\'s hard-handed vice president, becomes its master.',
    takesOver: { railroad: 'louisville-nashville', from: 'board', year: 1882, month: 1, text: 'Milton H. Smith is made president of the Louisville and Nashville. He means the road to own the coal and iron country, and every line to the Gulf.' },
    aims: { aggression: 0.7, raiding: 0.8, building: 0.6, pooling: 0.5, targets: ['nashville-chattanooga', 'south-north-alabama', 'alabama-florida', 'pensacola-georgia', 'nashville-decatur'], summary: 'Makes the Louisville and Nashville the master of the Gulf, and crushes any road that gets in the way.' },
  },
  {
    id: 'flagler', name: 'Henry M. Flagler', born: 1830, arrives: 1885, arrivesMonth: 1, color: '#7a5a1f', cash: 4_000_000,
    blurb: 'Rockefeller\'s partner in Standard Oil. He came to St. Augustine for his wife\'s health and stayed to build hotels, and railroads to carry guests to them.',
    arrivesText: 'Henry Flagler of Standard Oil, wintering at St. Augustine, decides to build a hotel there, and a railroad to bring the guests.',
    takesOver: { railroad: 'jacksonville-st-augustine', from: 'board', year: 1885, month: 12, text: 'Henry Flagler buys the Jacksonville and St. Augustine and means to make it a road fit for his hotel guests.' },
    aims: { aggression: 0.2, raiding: 0.4, building: 0.9, pooling: 0.4, plans: [['jacksonville-st-augustine', 'jacksonville', 'st-augustine']], summary: 'Builds Florida a railroad and a coast of hotels, with Standard Oil money and no hurry for a return.' },
  },
  {
    id: 'inman', name: 'John H. Inman', born: 1844, arrives: 1886, arrivesMonth: 1, color: '#5a1f4f', cash: 1_000_000,
    blurb: 'A Tennessee boy who clerked in Augusta before the war and made a fortune in New York cotton after it. He and his friends gather the Richmond and Danville, the East Tennessee and the Central of Georgia into one holding company.',
    arrivesText: 'John Inman, a Tennessee boy who made a fortune in cotton in New York, takes charge of the Richmond Terminal.',
    aims: { aggression: 0.5, raiding: 0.2, building: 0.3, pooling: 0.6, summary: 'Runs the Richmond Terminal, which buys up a Southern system on credit faster than it can earn its interest.' },
  },
  {
    id: 'morgan', name: 'J. Pierpont Morgan', born: 1837, arrives: 1893, arrivesMonth: 5, color: '#232323', cash: 10_000_000,
    blurb: 'The New York banker who reorganizes bankrupt roads. When the Richmond Terminal fails, its creditors will come to him.',
    arrivesText: 'With the Richmond Terminal in receivership, its bondholders bring in Drexel, Morgan and Company to reorganize it.',
    aims: { aggression: 0.2, raiding: 1, building: 0, pooling: 0.9, targets: ['richmond-danville', 'east-tennessee-georgia', 'east-tennessee-virginia', 'central-georgia', 'charlotte-sc', 'georgia-rr'], summary: 'Buys the bankrupt roads out of receivership and joins them into one Southern Railway under a voting trust.' },
  },
  // The holding companies, which sit in a road's chair as a baron does (holding.ts).
  {
    id: 'security-co', name: 'The Security Company', born: 1871, arrives: 1871, arrivesMonth: 3, color: '#3f86b5', cash: 0,
    blurb: 'The Southern Railway Security Company, chartered in Pennsylvania. It builds nothing and runs no trains. It buys control of Southern roads for the Pennsylvania Railroad\'s friends, with their money and in its own name.',
    arrivesText: 'The Southern Railway Security Company opens its books in Philadelphia. Tom Scott and J. Edgar Thomson of the Pennsylvania are behind it, with six million dollars to buy the weak roads of the South.',
    firm: {
      short: 'Security Co.', sponsors: ['thomson', 'scott'],
      calls: [
        { at: [1871, 3], amount: 6 * M },
        { at: [1872, 4], amount: 5 * M, text: 'The Security Company calls on its subscribers for five million dollars more. No one in the South has seen so much money since the war.' },
      ],
      targets: ['richmond-danville', 'charlotte-sc', 'east-tennessee-georgia', 'wilmington-weldon', 'wilmington-manchester', 'atlanta-west-point', 'greenville-columbia', 'raleigh-gaston', 'memphis-charleston'],
      dated: [{ railroad: 'richmond-danville', at: [1871, 8] }, { railroad: 'east-tennessee-georgia', at: [1872, 5] }],
      until: [1873, 12], stopsInPanic: true,
      stopText: 'The Security Company stops buying. Its subscribers have troubles of their own since the panic, and they answer no more calls.',
      sells: { at: [1875, 3], text: 'The Pennsylvania\'s friends have had enough of the South. The Security Company will sell its roads one by one, for what they bring.' },
      discount: 0.3,
    },
  },
  {
    id: 'richmond-terminal', name: 'The Richmond Terminal', born: 1880, arrives: 1880, arrivesMonth: 3, color: '#8a2f55', cash: 0,
    blurb: 'The Richmond and West Point Terminal Railway and Warehouse Company. Virginia chartered it to run a wharf. It holds railroad stocks, borrows on them to buy more, and pays the interest out of whatever its roads can be made to pay.',
    arrivesText: 'Virginia charters the Richmond and West Point Terminal Railway and Warehouse Company. The name says a wharf and a shed. The charter lets it hold the stock of any railroad in the South.',
    firm: {
      short: 'Terminal', sponsors: ['inman'],
      calls: [
        { at: [1880, 3], amount: 3 * M },
        { at: [1882, 2], amount: 2 * M },
        { at: [1886, 10], amount: 5 * M, text: 'The Richmond Terminal sells five million dollars of new stock in New York. John Inman and his friends mean to have every road from the Potomac to the Mississippi.' },
      ],
      targets: ['charlotte-sc', 'greenville-columbia', 'orange-alexandria', 'western-nc', 'richmond-danville', 'east-tennessee-georgia', 'central-georgia', 'georgia-rr', 'memphis-charleston', 'southwestern-ga', 'raleigh-gaston'],
      dated: [{ railroad: 'richmond-danville', at: [1886, 11] }, { railroad: 'east-tennessee-georgia', at: [1887, 1] }, { railroad: 'central-georgia', at: [1888, 10] }],
      borrows: 0.6, milks: { at: [1887, 6], share: 0.05 },
      until: [1891, 12],
      stopText: 'The Richmond Terminal stops buying. The bankers have asked to see its books.',
      fails: { at: [1892, 3], text: 'The Richmond Terminal fails. A committee finds that it has paid its dividends by borrowing, and that its presidents sold it their own roads at their own prices. Its bonds go unpaid, and its roads go to the receivers with it.', receivers: true },
      discount: 0.4, heir: 'morgan',
    },
  },
];

// The scheduled unions of the war\'s roads into systems.
const consolidations: Consolidation[] = [
  {
    id: 'etvg', year: 1869, month: 11, into: 'east-tennessee-georgia',
    name: 'East Tennessee, Virginia and Georgia Railroad', short: 'East Tenn., Va. & Ga.',
    premiumIn: 'stock',
    members: [{ railroad: 'east-tennessee-georgia', premium: 0 }, { railroad: 'east-tennessee-virginia', premium: 0.05 }],
    announce: { year: 1869, month: 8, text: 'The two East Tennessee roads agree to join as one company, the East Tennessee, Virginia and Georgia, from Bristol to Chattanooga and Dalton.' },
    text: 'The East Tennessee, Virginia and Georgia Railroad is organized, two hundred and seventy miles down the Great Valley from Bristol to Chattanooga and Dalton.',
  },
  {
    id: 'amo', year: 1870, month: 11, into: 'virginia-tennessee',
    name: 'Atlantic, Mississippi and Ohio Railroad', short: 'Atlantic, Miss. & Ohio',
    premiumIn: 'bonds', bondRate: 0.07, sameController: true,
    members: [{ railroad: 'virginia-tennessee', premium: 0 }, { railroad: 'south-side', premium: 0.05 }, { railroad: 'norfolk-petersburg', premium: 0.1 }],
    announce: { year: 1870, month: 6, text: 'The Virginia legislature passes Mahone\'s consolidation bill. The Norfolk and Petersburg, the South Side and the Virginia and Tennessee may become one company, if one man holds them all.' },
    text: 'The Atlantic, Mississippi and Ohio Railroad is organized from Norfolk to Bristol, four hundred and eight miles. All Manassas and Obstruction, the papers call it, after its president.',
  },
];

export const south1865: RailScenario = {
  id: 'south-1865',
  name: 'Reconstruction',
  region: 'The South',
  startYear: 1865,
  startMonth: 5,
  endYear: 1894,
  startingCash: 300_000,
  opening: 'The war is over. The armies are handing back railroads with their bridges burned, their rails twisted round trees and their engines worn out, and the army has engines and cars of its own to sell.',
  cities: [...cities, ...edgeTownsOf('south-1865')],
  edgeLines: edgeLinesOf('south-1865'),
  railroads,
  barons,
  consolidations,
  association: {
    name: 'Southern Railway and Steamship Association', short: 'Southern Association', commissioner: 'Albert Fink',
    from: [1875, 10], until: [1887, 2],
    text: 'The roads of the South, worn out with cutting one another\'s rates, meet at Atlanta and form the Southern Railway and Steamship Association. Albert Fink of the Louisville and Nashville is its commissioner. Every member charges one tariff, and he divides the traffic among them.',
    endText: 'The Interstate Commerce Act takes force, and pooling is a crime. The Southern Railway and Steamship Association gives back its members\' deposits. It will go on publishing rates, and hopes that they will be kept.',
  },
  bounds: { west: -99.0, east: -75.3, south: 27.3, north: 39.45 },
  sourceNote: 'Routes and mileages follow the lines as they stood when the armies gave them back in 1865, and the plans of each company as they were carried out. Capital figures are approximate, chosen to show each company\'s size against the others. Populations are reckoned between the censuses of 1860 and 1870.',
};
