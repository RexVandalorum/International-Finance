import type { RoadHistory } from './history';

// The British companies of 1848 to 1914, for the Company History at the head
// of a road's log. Those the Railway Mania already tells of are in history.ts.

export const INTEREST_HISTORIES: Record<string, RoadHistory> = {
  'london-north-western': {
    founders: 'The London and Birmingham, the Grand Junction and the Manchester and Birmingham, joined by George Carr Glyn and Captain Mark Huish.',
    milestones: [
      [1846, 'Formed in July, the largest joint-stock company in the world.'],
      [1851, 'Carries three-quarters of a million people to the Great Exhibition.'],
      [1858, 'Captain Huish, who fought every neighbor the company had, resigns.'],
      [1862, 'Lays some of the first steel rails in the world, at Crewe, and will soon roll its own.'],
      [1888, 'Races the East Coast companies to Edinburgh.'],
      [1923, 'Becomes the largest part of the London, Midland and Scottish.'],
    ],
  },
  'lancaster-carlisle': {
    founders: 'Joseph Locke\'s survey, Thomas Brassey\'s ten thousand men, and the companies to the south who wanted a road to Scotland.',
    milestones: [
      [1846, 'Opens in December over Shap summit, 916 feet, with no tunnel. Locke went over the fells rather than wait for one.'],
      [1859, 'Leased for nine hundred years to the London and North Western.'],
      [1879, 'Bought outright.'],
    ],
  },
  'chester-holyhead': {
    founders: 'The London and Birmingham\'s directors, with Robert Stephenson for engineer and the Irish Mail in mind.',
    milestones: [
      [1847, 'A cast-iron bridge over the Dee at Chester breaks under a train and kills five.'],
      [1848, 'Opens to Bangor, and on the island from Llanfair to Holyhead.'],
      [1850, 'The Britannia Bridge carries trains across the Menai Strait.'],
      [1859, 'Bought by the London and North Western.'],
    ],
  },
  'birkenhead-lancashire': {
    founders: 'The Chester and Birkenhead, and Cheshire men who wanted a road to Manchester that was not the North Western\'s.',
    milestones: [
      [1850, 'Opens from Chester to Walton Junction near Warrington.'],
      [1860, 'Taken over jointly by the North Western and the Great Western, which had both been trying to keep the other out.'],
    ],
  },
  'shrewsbury-chester': {
    founders: 'The coal and iron masters of Ruabon and Wrexham.',
    milestones: [
      [1846, 'The first piece opens from Chester to Ruabon.'],
      [1848, 'Henry Robertson\'s viaducts at Chirk and Cefn carry the line to Shrewsbury.'],
      [1850, 'The North Western\'s men at Chester throw its booking clerk out of the station, with his tickets after him.'],
      [1854, 'Amalgamated with the Great Western, which so reaches the Mersey.'],
    ],
  },
  'shrewsbury-birmingham': {
    founders: 'Shropshire men who would not sell to the North Western.',
    milestones: [
      [1849, 'Opens from Shrewsbury to Wolverhampton and starts a war of fares, down to a shilling for thirty miles.'],
      [1854, 'Amalgamated with the Great Western.'],
    ],
  },
  'shrewsbury-hereford': {
    founders: 'Local men, and Thomas Brassey, who built it and then worked it himself on lease.',
    milestones: [
      [1852, 'Opens to Ludlow.'],
      [1853, 'Opens throughout to Hereford.'],
      [1862, 'Leased jointly to the North Western and the Great Western.'],
    ],
  },
  'north-staffordshire': {
    founders: 'The potters of Stoke, with John Lewis Ricardo in the chair.',
    milestones: [
      [1848, 'Opens through the Potteries. Everybody calls it the Knotty, from the Staffordshire knot on its engines.'],
      [1850, 'Forty miles of railway put every town in the Potteries on a line, and the company owns the Trent and Mersey Canal besides.'],
      [1923, 'Still independent, and still paying, when it is put into the London, Midland and Scottish.'],
    ],
  },
  'lancashire-yorkshire': {
    founders: 'The Manchester and Leeds, under a new name, with five smaller companies it had swallowed.',
    milestones: [
      [1841, 'The Manchester and Leeds opens through Summit Tunnel, the longest in the world in its day.'],
      [1847, 'Becomes the Lancashire and Yorkshire.'],
      [1859, 'Amalgamates with the East Lancashire after ten years of fighting it.'],
      [1889, 'John Aspinall opens the works at Horwich, and the worst railway in England sets about becoming one of the best.'],
      [1904, 'Electric trains run from Liverpool to Southport.'],
      [1922, 'Joins the London and North Western a year before everyone else has to.'],
    ],
  },
  'east-lancashire': {
    founders: 'The mill owners of Bury, Rossendale and Accrington.',
    milestones: [
      [1846, 'Opens from Clifton to Rawtenstall.'],
      [1849, 'The Lancashire and Yorkshire drops a balk of timber across the line at Clifton to stop its trains. The two companies block the junction with engines on both sides until everyone goes home.'],
      [1859, 'Joins the Lancashire and Yorkshire.'],
    ],
  },
  blackburn: {
    founders: 'William Henry Hornby and the cotton men of Blackburn and Bolton.',
    milestones: [
      [1848, 'Opens from Bolton to Blackburn, after a viaduct at Tockholes fell down in the building.'],
      [1850, 'Reaches Clitheroe and Chatburn.'],
      [1858, 'Shared out between the Lancashire and Yorkshire and the East Lancashire.'],
    ],
  },
  'st-helens': {
    founders: 'The coal and glass masters of St. Helens. The canal is older than the railway and the two joined in 1845.',
    milestones: [
      [1833, 'Opens to the Mersey at Runcorn Gap, with inclines worked by engines.'],
      [1853, 'Widnes, at its dock, begins to fill with alkali works.'],
      [1864, 'Bought by the London and North Western.'],
    ],
  },
  furness: {
    founders: 'The Duke of Buccleuch and the Earl of Burlington, later Duke of Devonshire, to bring slate and iron ore down to Barrow.',
    milestones: [
      [1846, 'Opens from Kirkby and Dalton to a jetty at Barrow, then a village of a few hundred people.'],
      [1850, 'Henry Schneider finds one of the richest beds of iron ore in England at Park.'],
      [1857, 'The line round Morecambe Bay by Ulverston and Lancaster joins it to the rest of the country.'],
      [1867, 'The company opens Barrow docks. James Ramsden, its manager, is the first mayor of the town he laid out.'],
      [1923, 'Goes into the London, Midland and Scottish.'],
    ],
  },
  'whitehaven-junction': {
    founders: 'The Earl of Lonsdale and the coal owners of west Cumberland.',
    milestones: [
      [1847, 'Opens from Whitehaven to Maryport, under the cliffs and within reach of the sea.'],
      [1866, 'Bought by the London and North Western.'],
    ],
  },
  'maryport-carlisle': {
    founders: 'Coal owners of the Ellen valley, on a survey by George Stephenson.',
    milestones: [
      [1840, 'The first seven miles open from Maryport.'],
      [1845, 'Opens throughout to Carlisle.'],
      [1848, 'Leased to Mr. Hudson\'s York, Newcastle and Berwick, until Parliament throws the lease out.'],
      [1873, 'Pays thirteen percent, more than any large railway in Britain.'],
      [1923, 'Goes into the London, Midland and Scottish, forty-three miles long and never beaten.'],
    ],
  },
  'york-newcastle-berwick': {
    founders: 'George Hudson, out of the York and Newcastle and the Newcastle and Berwick.',
    milestones: [
      [1847, 'Formed in August, with Mr. Hudson in the chair.'],
      [1849, 'The High Level Bridge opens at Newcastle. Mr. Prance asks about some shares, and Mr. Hudson is out by May.'],
      [1850, 'The Queen opens the Royal Border Bridge at Berwick.'],
      [1854, 'Joins the York and North Midland and the Leeds Northern as the North Eastern Railway.'],
      [1863, 'The North Eastern takes the Stockton and Darlington, and has nearly the whole of the North East to itself.'],
      [1904, 'Electric trains on Tyneside.'],
      [1923, 'Becomes part of the London and North Eastern.'],
    ],
  },
  'leeds-thirsk': {
    founders: 'Leeds merchants tired of paying Mr. Hudson to go to the North.',
    milestones: [
      [1849, 'Opens through Bramhope Tunnel, over two miles, which cost twenty-four lives. There is a model of the tunnel mouth in Otley churchyard for them.'],
      [1851, 'Becomes the Leeds Northern.'],
      [1854, 'Joins the North Eastern.'],
    ],
  },
  'stockton-hartlepool': {
    founders: 'Christopher Tennant of Stockton, and after him Ralph Ward Jackson, who built West Hartlepool on the sand dunes.',
    milestones: [
      [1841, 'Opens from Billingham to Hartlepool.'],
      [1847, 'Ward Jackson opens his own dock beside the old town.'],
      [1853, 'The West Hartlepool Harbour and Railway Company.'],
      [1862, 'Ward Jackson is turned out over colliery ventures the company had no power to make.'],
      [1865, 'Bought by the North Eastern.'],
    ],
  },
  'manchester-sheffield': {
    founders: 'The Sheffield, Ashton-under-Lyne and Manchester, which had tunneled the Pennines at Woodhead, and the companies toward Grimsby.',
    milestones: [
      [1845, 'Woodhead Tunnel opens, three miles long. The navvies died of it at a higher rate than soldiers at Waterloo.'],
      [1852, 'Opens the Royal Dock at Grimsby.'],
      [1864, 'Sir Edward Watkin takes the chair, and keeps it for thirty years.'],
      [1897, 'Becomes the Great Central.'],
      [1899, 'Reaches London at Marylebone, the last main line to do so. Wags say that its old initials meant Money Sunk and Lost, and its new ones Gone Completely.'],
      [1923, 'Becomes part of the London and North Eastern.'],
    ],
  },
  'south-yorkshire': {
    founders: 'The Earl Fitzwilliam\'s agents and the coal owners of Barnsley.',
    milestones: [
      [1849, 'Opens from Doncaster to Swinton.'],
      [1851, 'Reaches Barnsley, and sends its coal to London by the Great Northern.'],
      [1864, 'Leased by the Manchester, Sheffield and Lincolnshire.'],
      [1874, 'Bought by it.'],
    ],
  },
  'great-northern': {
    founders: 'Edmund Denison of Doncaster, against every existing company between London and York.',
    milestones: [
      [1846, 'Gets its Act after the most costly fight ever seen in Parliament.'],
      [1850, 'Opens from a shed in Maiden Lane to Peterborough.'],
      [1852, 'King\'s Cross opens, on the site of a smallpox hospital.'],
      [1856, 'Leopold Redpath, its registrar, is found to have forged a quarter of a million of its stock.'],
      [1862, 'The first Scotch Express leaves at ten in the morning. It will be called the Flying Scotsman.'],
      [1870, 'Patrick Stirling builds his first single-driver with a wheel eight feet across.'],
      [1923, 'Becomes part of the London and North Eastern.'],
    ],
  },
  norfolk: {
    founders: 'Samuel Morton Peto, who built it, and the Yarmouth and Norwich it grew from.',
    milestones: [
      [1844, 'The Yarmouth and Norwich opens, the first railway in Norfolk.'],
      [1847, 'Joined to Lowestoft, which Mr. Peto has bought.'],
      [1848, 'Worked by the Eastern Counties.'],
      [1862, 'Becomes part of the Great Eastern.'],
    ],
  },
  'eastern-union': {
    founders: 'John Chevallier Cobbold and the men of Ipswich, when the Eastern Counties ran out of money at Colchester.',
    milestones: [
      [1846, 'Opens from Colchester to Ipswich.'],
      [1849, 'Reaches Norwich, by a station of its own.'],
      [1854, 'Handed to the Eastern Counties to work.'],
      [1862, 'Becomes part of the Great Eastern.'],
    ],
  },
  'east-anglian': {
    founders: 'The merchants of King\'s Lynn.',
    milestones: [
      [1847, 'Three small companies from Lynn to Ely, Dereham and Huntingdon become one.'],
      [1850, 'In the hands of a receiver, with bailiffs riding on the engines.'],
      [1852, 'Worked by the Eastern Counties.'],
      [1862, 'Becomes part of the Great Eastern.'],
    ],
  },
  'south-devon': {
    founders: 'The Great Western, the Bristol and Exeter, and Isambard Brunel, who talked them into the atmospheric system.',
    milestones: [
      [1847, 'Trains are drawn along the sea wall by a vacuum in a pipe, with no engine, at up to sixty-eight miles an hour.'],
      [1848, 'The leather flap that seals the pipe has rotted. On the ninth of September the pumps stop for good, and Brunel takes no fee.'],
      [1849, 'Opens to Plymouth, with steam engines on hills laid out to do without them.'],
      [1876, 'Bought by the Great Western.'],
    ],
  },
  cornwall: {
    founders: 'Cornishmen, with money from the Great Western and its friends.',
    milestones: [
      [1846, 'Gets its Act for a line from Plymouth to Falmouth.'],
      [1859, 'Prince Albert opens the Royal Albert Bridge at Saltash. The line runs to Truro over thirty-four timber viaducts.'],
      [1863, 'Reaches Falmouth.'],
      [1889, 'Bought by the Great Western.'],
    ],
  },
  'west-cornwall': {
    founders: 'The old Hayle Railway of the copper mines, taken over and stretched both ways.',
    milestones: [
      [1852, 'Opens from Penzance to Truro on the narrow gauge.'],
      [1866, 'A third rail lets broad gauge trains through from Paddington.'],
      [1876, 'The Great Western takes it into its own hands.'],
    ],
  },
  'south-wales': {
    founders: 'Charles Russell and the Great Western, to reach Ireland from the coast of Pembrokeshire.',
    milestones: [
      [1850, 'Opens from Chepstow to Swansea.'],
      [1852, 'Brunel\'s bridge over the Wye at Chepstow joins it to England.'],
      [1856, 'Ends at Neyland on Milford Haven. The famine has killed the trade it was to have at Fishguard.'],
      [1863, 'Amalgamated with the Great Western.'],
      [1872, 'The whole line is changed to narrow gauge in a fortnight.'],
    ],
  },
  'oxford-worcester': {
    founders: 'The glass and iron masters of Worcestershire, promised a dividend by the Great Western and then not given it.',
    milestones: [
      [1845, 'Its Act passes against the advice of the Board of Trade.'],
      [1851, 'Three thousand navvies fight a pitched battle at Campden Tunnel, with Mr. Brunel in command of one side, while a magistrate reads the Riot Act.'],
      [1853, 'Opens throughout. The public calls it the Old Worse and Worse.'],
      [1860, 'Joins two neighbors as the West Midland.'],
      [1863, 'Amalgamated with the Great Western.'],
    ],
  },
  'newport-hereford': {
    founders: 'Monmouthshire coal and iron owners looking for a way north.',
    milestones: [
      [1854, 'Opens from Pontypool to Hereford.'],
      [1857, 'Crumlin Viaduct, two hundred feet high and as light as lace, carries its branch across the Ebbw.'],
      [1860, 'Joins the West Midland, and with it the Great Western in 1863.'],
    ],
  },
  caledonian: {
    founders: 'John James Hope Johnstone of Annandale, with Joseph Locke\'s survey and English money.',
    milestones: [
      [1848, 'Opens from Carlisle to Edinburgh and Glasgow over Beattock summit.'],
      [1850, 'All but bankrupt. The shares that were at fifty are at seven.'],
      [1866, 'Swallows the Scottish North Eastern and reaches Aberdeen.'],
      [1895, 'Runs Perth to Aberdeen, ninety miles, in eighty minutes in the race to the North.'],
      [1923, 'Joins the London, Midland and Scottish, some months late, after an argument over its accounts.'],
    ],
  },
  'glasgow-dumfries': {
    founders: 'The Glasgow, Paisley, Kilmarnock and Ayr, to reach England by the valley of the Nith.',
    milestones: [
      [1848, 'Opens from Dumfries to Gretna.'],
      [1850, 'Opens throughout, and joins the Ayr company as the Glasgow and South Western.'],
    ],
  },
  'north-british': {
    founders: 'John Learmonth of Edinburgh.',
    milestones: [
      [1846, 'Opens from Edinburgh to Berwick, the first railway over the Border.'],
      [1849, 'Reaches Hawick, by a line across the Moorfoots.'],
      [1862, 'The Waverley Route opens through to Carlisle.'],
      [1866, 'Richard Hodgson, its chairman, is found to have been paying dividends out of nothing and is turned out.'],
      [1879, 'The Tay Bridge falls with a train on it.'],
      [1890, 'The Forth Bridge opens.'],
      [1923, 'Becomes part of the London and North Eastern.'],
    ],
  },
  'edinburgh-northern': {
    founders: 'Fife lairds and linen men.',
    milestones: [
      [1848, 'Opens across Fife from Burntisland to the Tay.'],
      [1850, 'Thomas Bouch puts goods wagons on a steamer to cross the Forth, the first train ferry in the world.'],
      [1862, 'Joins the North British.'],
    ],
  },
  'scottish-central': {
    founders: 'The Provosts of Perth and Stirling, with the North Western\'s encouragement.',
    milestones: [
      [1848, 'Opens from the Caledonian at Greenhill to Stirling and Perth.'],
      [1865, 'Amalgamated with the Caledonian.'],
    ],
  },
  'scottish-midland': {
    founders: 'Landowners of Strathmore.',
    milestones: [
      [1848, 'Opens from Perth to Forfar.'],
      [1856, 'Joins the Aberdeen as the Scottish North Eastern.'],
      [1866, 'Goes with it to the Caledonian.'],
    ],
  },
  'dundee-perth': {
    founders: 'Dundee merchants and shipowners.',
    milestones: [
      [1847, 'Opens along the Carse of Gowrie to the edge of Perth.'],
      [1849, 'Crosses the Tay into Perth.'],
      [1863, 'Joins the Scottish Central, and in 1865 the Caledonian.'],
    ],
  },
  aberdeen: {
    founders: 'Aberdeen bankers, advocates and granite masters.',
    milestones: [
      [1846, 'A viaduct over the Dee falls while it is being built, and kills seven men.'],
      [1850, 'Reaches Aberdeen at Ferryhill.'],
      [1856, 'Joins the Scottish Midland as the Scottish North Eastern.'],
      [1866, 'Amalgamated with the Caledonian.'],
    ],
  },
  'great-north-scotland': {
    founders: 'Aberdeen men who meant to build to Inverness.',
    milestones: [
      [1854, 'Opens from Kittybrewster to Huntly on the bed of a canal it bought. The contractor cut the bank before the last boats were out.'],
      [1858, 'Reaches Keith and stops there, and Inverness builds to meet it.'],
      [1867, 'The new station at Aberdeen ends years in which its trains left while the passengers from the south were running for them.'],
      [1923, 'Becomes part of the London and North Eastern.'],
    ],
  },
  'north-western-little': {
    founders: 'Skipton and Settle men, with a line to Scotland in view that they could not afford.',
    milestones: [
      [1849, 'Opens from Skipton to Ingleton.'],
      [1850, 'Opens through to Lancaster and Morecambe.'],
      [1852, 'Worked by the Midland, which will one day build to Carlisle from it.'],
      [1871, 'Bought by the Midland.'],
    ],
  },
  'north-devon': {
    founders: 'Barnstaple men, with Thomas Brassey, who built it and leased it.',
    milestones: [
      [1854, 'Opens from Crediton to Barnstaple on the broad gauge.'],
      [1863, 'Leased to the London and South Western, which lays a third rail.'],
      [1865, 'Amalgamated with it.'],
    ],
  },
  'london-tilbury': {
    founders: 'George Parker Bidder and the contractors Peto, Brassey and Betts.',
    milestones: [
      [1854, 'Opens to Tilbury, for the boats to Gravesend.'],
      [1856, 'Reaches Southend.'],
      [1912, 'Bought by the Midland, to the astonishment of the Great Eastern.'],
    ],
  },
  'london-chatham': {
    founders: 'Kentish landowners led by Lord Sondes, whom the South Eastern had declined to serve.',
    milestones: [
      [1858, 'The East Kent opens from Faversham to Chatham.'],
      [1861, 'Now the London, Chatham and Dover, it reaches Dover Harbour.'],
      [1864, 'Crosses the Thames into the City, by a bridge that spoils the view of St. Paul\'s.'],
      [1866, 'Ruined with Peto and Betts in the Overend crash. James Staats Forbes nurses it along for thirty years.'],
      [1899, 'Joins the South Eastern to work as one.'],
    ],
  },
  metropolitan: {
    founders: 'Charles Pearson, Solicitor to the City of London, who preached it for twenty years and died four months before it opened.',
    milestones: [
      [1854, 'Its Act passes. The money cannot be found.'],
      [1859, 'The City of London takes £200,000 of the shares, and the digging can begin.'],
      [1862, 'The Fleet sewer bursts into the works at Farringdon Street.'],
      [1863, 'Opens on January 10, the first underground railway in the world.'],
      [1865, 'Reaches Moorgate Street.'],
      [1872, 'Sir Edward Watkin takes the chair after the shareholders\' revolt, and looks north to the country.'],
      [1884, 'The Inner Circle is closed at last, twenty years after it was planned.'],
      [1905, 'Runs its first electric trains.'],
      [1933, 'Taken over by the London Passenger Transport Board.'],
    ],
  },
  district: {
    founders: 'The Earl of Devon and directors of the Metropolitan, to finish the Inner Circle.',
    milestones: [
      [1864, 'Its Act passes, for the southern half of the Circle.'],
      [1868, 'Opens from South Kensington to Westminster on Christmas Eve.'],
      [1870, 'Runs in the new Thames Embankment to Blackfriars.'],
      [1871, 'Reaches Mansion House, in the City, and has spent every penny.'],
      [1872, 'James Staats Forbes becomes its chairman, and Watkin has him to fight on the north side of the river too.'],
      [1901, 'Charles Tyson Yerkes of Chicago buys it, to make it electric.'],
      [1933, 'Taken over by the London Passenger Transport Board.'],
    ],
  },
  'city-south-london': {
    founders: 'James Henry Greathead, who had made a shield for cutting through clay, and Charles Grey Mott of the Great Western.',
    milestones: [
      [1884, 'Its Act passes, for trains to be hauled by a cable. The cable company fails before they are needed.'],
      [1890, 'Opens in December, the first deep electric railway in the world. The carriages have slits for windows and are called padded cells.'],
      [1900, 'Reaches Moorgate Street by a new pair of tunnels.'],
      [1907, 'Reaches Euston.'],
      [1913, 'Bought by the Underground, on New Year\'s Day.'],
      [1933, 'Taken over by the London Passenger Transport Board.'],
    ],
  },
  'central-london': {
    founders: 'Ernest Cassel, the Rothschilds and Darius Ogden Mills, with Greathead and Sir John Fowler for engineers.',
    milestones: [
      [1891, 'Its Act passes. It takes four more years to find the money.'],
      [1900, 'Opens on July 30 from Shepherd\'s Bush to the Bank, at twopence for any distance. The newspapers call it the Twopenny Tube.'],
      [1903, 'Gives up its heavy locomotives, which had been shaking the houses above, for trains with motors in the carriages.'],
      [1907, 'Gives up the twopenny fare. Motor omnibuses have been taking the passengers.'],
      [1913, 'Bought by the Underground, on New Year\'s Day.'],
      [1933, 'Taken over by the London Passenger Transport Board.'],
    ],
  },
  'underground-electric': {
    founders: 'Charles Tyson Yerkes of Chicago, with Speyer Brothers to sell the shares.',
    milestones: [
      [1902, 'Formed in April to dig three tubes and to make the District electric.'],
      [1905, 'The power house at Lots Road is lit. Yerkes dies in New York on December 29.'],
      [1906, 'The Baker Street and Waterloo opens in March, and the Great Northern, Piccadilly and Brompton in December.'],
      [1907, 'The Hampstead tube opens in June, with free rides for a hundred and fifty thousand people on the first day.'],
      [1908, 'Its notes fall due in June and cannot be paid. Sir Edgar Speyer has them changed for longer ones.'],
      [1912, 'Buys the London General Omnibus Company, which keeps it alive.'],
      [1933, 'Taken over by the London Passenger Transport Board.'],
    ],
  },
  highland: {
    founders: 'Highland chiefs and Inverness lawyers, with Joseph Mitchell for engineer.',
    milestones: [
      [1855, 'The Inverness and Nairn opens, fifteen miles, joined to no other railway.'],
      [1863, 'The line over Drumochter opens to Perth, 1,484 feet up, the highest main line in Britain.'],
      [1865, 'Becomes the Highland Railway.'],
      [1874, 'Reaches Wick and Thurso, a good deal of the way on the Duke of Sutherland\'s money.'],
      [1897, 'Reaches Kyle of Lochalsh.'],
      [1923, 'Becomes part of the London, Midland and Scottish.'],
    ],
  },
  cambrian: {
    founders: 'David Davies of Llandinam, a sawyer who became a contractor, and the wool towns of the upper Severn.',
    milestones: [
      [1859, 'Its first piece opens from Llanidloes to Newtown, joined to nothing.'],
      [1864, 'Four companies become the Cambrian Railways.'],
      [1867, 'Runs along Cardigan Bay to Pwllheli over Barmouth Bridge, half a mile of timber.'],
      [1923, 'Becomes part of the Great Western.'],
    ],
  },
  portpatrick: {
    founders: 'The Earl of Stair and the men of Galloway, for the short sea passage to Ireland.',
    milestones: [
      [1861, 'Opens from Castle Douglas to Stranraer.'],
      [1862, 'Reaches Portpatrick, where the Government gives the harbor up to the waves.'],
      [1885, 'Bought by four companies together, two English and two Scottish.'],
    ],
  },
  'brecon-merthyr': {
    founders: 'Brecon gentlemen and the Dowlais ironworks.',
    milestones: [
      [1863, 'Opens over the Beacons by Torpantau, the highest tunnel in Britain, and down seven miles at one in thirty-eight.'],
      [1868, 'Opens throughout to Merthyr.'],
      [1878, 'A coal train runs away down the Seven Mile Bank with four engines on it.'],
      [1922, 'Becomes part of the Great Western.'],
    ],
  },
  'somerset-dorset': {
    founders: 'The Clarks of Street, who made shoes, and landowners in Dorset.',
    milestones: [
      [1862, 'The Somerset Central and the Dorset Central become one.'],
      [1874, 'Opens over the Mendips to Bath, which ruins it.'],
      [1875, 'Leased by the Midland and the South Western, before the Great Western knows it is for sale.'],
      [1876, 'Two trains meet on its single line at Radstock on August Bank Holiday.'],
    ],
  },
  'cheshire-lines': {
    founders: 'Edward Watkin, for the Sheffield, the Great Northern and the Midland.',
    milestones: [
      [1866, 'Three companies share in lines meant to break the North Western\'s hold on Liverpool.'],
      [1873, 'Opens from Manchester to Liverpool, and soon runs a train every hour in forty-five minutes.'],
      [1880, 'Manchester Central opens, with one arch of 210 feet.'],
    ],
  },
  'hull-barnsley': {
    founders: 'The Corporation and merchants of Hull, who had the North Eastern on every side of them.',
    milestones: [
      [1885, 'Opens with a deep-water dock of its own, and with no money left at all.'],
      [1887, 'In the hands of receivers.'],
      [1899, 'Agrees with its old enemy to build a new dock together.'],
      [1922, 'Becomes part of the North Eastern.'],
    ],
  },
  'eastern-midlands': {
    founders: 'Norfolk and Lincolnshire landowners, a small line at a time.',
    milestones: [
      [1883, 'Four small companies become the Eastern and Midlands.'],
      [1887, 'Reaches Cromer.'],
      [1893, 'Bought by the Midland and the Great Northern together, to carry Leicester to the seaside.'],
    ],
  },
  barry: {
    founders: 'David Davies and the coal owners of the Rhondda, who were tired of waiting for a berth at Cardiff.',
    milestones: [
      [1884, 'Gets its Act at the second try, after a fight that cost the two sides seventy thousand pounds.'],
      [1889, 'The dock opens on what was an island with a hundred people.'],
      [1897, 'Pays ten percent, as it does in most years.'],
      [1913, 'Ships eleven million tons, more coal than any other port in the world.'],
      [1922, 'Becomes part of the Great Western.'],
    ],
  },
  'west-highland': {
    founders: 'Highland landowners, with the North British to work it and the Government to help.',
    milestones: [
      [1894, 'Opens to Fort William. Across Rannoch Moor it floats on brushwood and turf.'],
      [1901, 'Reaches Mallaig over Robert McAlpine\'s viaducts of plain concrete.'],
      [1908, 'Bought by the North British.'],
    ],
  },
};
