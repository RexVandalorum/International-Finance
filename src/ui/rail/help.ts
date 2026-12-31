import type { Nation } from '../../sim/rail/era';

// The notes behind the question marks: what a thing means in the game, and
// what it was in the railroad world of 1865 to 1880.

export interface HelpEntry {
  title: string;
  game: string;
  /** A few short points, shown as a list after the text. */
  points?: readonly string[];
  history?: string;
}

export const HELP = {
  shares: {
    title: 'The share list',
    game: 'Every railroad on the map, with its share price, dividend and who controls it. Buy shares to earn dividends and, with enough, to win the vote at its annual meeting. Prices move each day with earnings, rumor and your own buying and selling. A big order walks the price against you, and selling back walks it down the same way, so shares bought and sold before the market moves on come back at a loss, paying the broker\'s commission and the dealers\' spread, a point a side and wider on a new road. A rise lasts only if the road earns it. Otherwise the price drifts back toward what it is worth.',
    history: 'Railroad shares were the heart of the New York Stock Exchange after the Civil War. Erie, New York Central and Pacific Mail traded so wildly that newspapers printed their prices on the front page.',
  },
  margin: {
    title: 'Buying on margin',
    game: 'You put up part of the price and your broker lends the rest against the shares. It multiplies gains and losses alike. If the price falls far enough the broker calls the loan and sells you out. Where the map has regional markets, brokers want more down and call sooner as money tightens, or when the railroads of the country are earning less.',
    history: 'Margin buying through call loans made the panics of 1869 and 1873 far worse, since falling prices forced sales, which pushed prices lower still.',
  },
  notoriety: {
    title: 'Notoriety',
    game: 'How much the public and the courts know of your dealings. Bribes, watered stock and corners raise it, and time and good works lower it. High notoriety brings lawsuits, investigations and hostile legislatures.',
    history: 'Jay Gould and Jim Fisk were household names for their raids on the Erie, and the Crédit Mobilier scandal of 1872 ended several political careers.',
  },
  gazette: {
    title: 'The Gazette',
    game: 'The day-by-day news of the game, from building and wrecks to, lawsuits, prices and what your rivals are up to. Filter it by kind, and choose which news pauses the clock. Click any item to change, for that kind of news, whether it shows for you and for others and whether it pauses the game. In the settings, untick a box to leave that kind of news out of the log, or tick Pause to stop the clock on the day it comes in.',
    history: 'Financial papers like the Commercial and Financial Chronicle, founded in 1865, carried railroad earnings and gossip to every broker in the country.',
  },
  treasury: {
    title: 'The treasury',
    game: "A railroad's own cash, kept apart from your personal fortune. It pays for building, upkeep, interest and dividends. A road that cannot meet its interest goes into receivership.",
  },
  bonds: {
    title: 'Bonds',
    game: 'A railroad borrows by selling bonds that pay a fixed interest each half-year. Bonds raise money for building without selling control, but missed interest puts the road into the hands of a receiver. A note you lent a road yourself can be sold to the Street from the Bonds table on its Finance tab, whether or not you still run the road. The buyers take it on the same terms, at what the road\'s bonds fetch, adjusted for the note\'s own rate.',
    points: [
      'Where the map has regional markets, one rule sets what every road pays to borrow and what its bonds fetch, the barons\' roads too. The Credit tile on a road\'s Finance tab shows it.',
      'Lenders look at how many times the earnings cover the interest, whether they are rising or falling, the debt against what the road is worth, and floating debt.',
      'When the railroads of the country earn less than last year, lenders grow careful with all of them. Rates rise, less is lent on lines still building, and rivals put off new ones.',
      'A road that has weakened may find its bankers will not refund bonds that fall due. The treasurer warns you a year ahead, and again at six months.',
    ],
    history: 'Most American railroads were built on bonds sold in London, Amsterdam and Frankfurt. When European buyers lost faith in 1873, construction across the country stopped almost overnight.',
  },
  newTrack: {
    title: 'New Track',
    game: '',
    points: [
      'For a new line, select a town on a route and then select additional desired destinations.',
      'For a spur, select one town and the spur leaves your track where the line passes nearest.',
      'For the route, select how direct you want the route from Air Line, Villages or Every Hamlet.',
      'Villages with a line grow faster, and once the population doubles to at least 3,000 it becomes a town and a station. Towns past 20,000 become cities.',
      'Pay the contractor in a mix of cash, bonds or new stock.',
      'A new line starts with a third of its local trade and grows for six years.',
    ],
  },
  construction: {
    title: 'Construction',
    game: 'Each railroad you control has a card at the top. Pick one to build for it. Your construction company and your works live in the Industry drawer. Below come all the work under way on your roads and your rivals\' roads, whether new lines, second tracks, steel or works. Each project is paid from the treasury month by month until it opens.',
  },
  improve: {
    title: 'Improving the line',
    game: 'A second track triples what a division can carry and ends the waits on the sidings. Steel rails last three times as long as iron and cut upkeep, and engines too heavy for iron must run light and slow until enough of the road is relaid. The engineer\'s payback counts both. The same contractors who build new track bid for the work, and you can pay them in cash, bonds and stock as for a new line. Stations, yards and other works go to local builders or your own company, for cash.',
    history: 'Bessemer steel rails cost twice as much as iron in 1867 but fell below iron by 1883. The Pennsylvania and New York Central were among the first to double-track their main lines.',
  },
  plant: {
    title: 'Engines and plant',
    game: '',
    points: [
      'Engines, cars, and shops and stations are rated 1 (1830) to 5 (the 1880s) and 6 (the 1930s), and rails by their iron or steel. Steel rail bears engines up to 5.5, so later engines come in at that rating under new names.',
      'Carries compares your track with a typical road of the same year, since better plant hauls more on the same track.',
      'Better engines run farther between changes and burn less coal.',
      'Shippers leave old plant for better-equipped rivals, and the men resent engines and couplers that maim them.',
      'The superintendent\'s budget buys engines and cars, and the chief engineer\'s builds shops and stations.',
      'Heavy engines need steel rails to pull full trains.',
    ],
  },
  divisions: {
    title: 'Divisions',
    game: 'Each stretch of the road between stations, with its track, the traffic it carried last month, and how full it is. A division past full makes trains late, which costs traffic and raises running costs and the risk of collisions.',
    history: 'Single-track roads ran by timetable and telegraph orders, and a missed meet at a siding caused many of the worst wrecks of the era.',
  },
  gauge: {
    title: 'Gauge',
    game: 'The width between the rails. Where two roads of different gauge meet, freight must be moved from car to car, which costs time and money and drives shippers away.',
    history: 'The Erie was built to six feet and many Southern roads to five. Most of the country converted to standard gauge by 1886, and the South changed over 11,500 miles in two days.',
  },
  works: {
    title: 'Works',
    game: 'Yards, shops, elevators, docks and sidings to mines and mills. Works raise the traffic a city sends by rail and cut the road\'s costs there. Some need what the country gives. A colliery wants coal, a furnace iron, a sawmill timber, tanks oil, a salt works salt, and stock pens cattle. Build in the cities the road reaches. Click one on the map, or pick it from the list. A work does most for a road where that city is a big share of its business, and the builders are paid from the treasury as they go. Yards and cottages do the same good in any city. A city has one union station, shared by the roads that pay for it. Join another road while it builds and split the bills, or buy an equal share of one that stands. The money goes to the roads already in it, and each road pays its share of the upkeep.',
  },
  infrastructure: {
    title: 'Infrastructure',
    game: 'The yards, shops, bridges and wharves along the line, both those that come with the track and the works the company has built.',
  },
  charter: {
    title: 'A new railroad',
    game: 'Charter a company of your own, sell its shares and bonds, and build from nothing. A state legislature must grant the charter, and your notoriety and lobbying help decide whether it does.',
    history: 'Each railroad needed a charter from a state legislature, and charters were bought and sold. Pennsylvania passed a general railroad law only in 1868.',
  },
  shell: {
    title: 'Construction companies',
    game: 'A company you own that builds the road at a markup and pays the difference out. It enriches you at the railroad\'s expense, and exposure brings a scandal, lawsuits and a committee of Congress that claws the money back. To organize one, pick the state that charters it. The party holding that house and the state\'s boss must be squared first, with cash or a slice of the company, though where a general incorporation law stands, no one need be. Others are worth cutting in, such as the parties and bosses where your roads run, and members of Congress. A friend who holds shares lends you his weight in his house (a party only while it holds it), keeps the story down, takes his part of every payout, and is named if the story breaks. A boss who falls takes the company\'s name into the papers with him. Pay capital into its treasury. It pays the officers before your pocket does, and the committee seizes it first. Choose how much of what it earns it pays out at once, and draw a dividend from the treasury when you like. The Finances tab keeps its books by year. Allot a share of it to be placed with members. Its president places shares in Congress and your lobbyist in the state houses he works. Members who hold them are your friends where they sit and keep the story down, but they share in everything it pays, and their names make the scandal worse. It needs officers. A president places the shares, a treasurer keeps the books clean (without one the talk builds faster), and a counsel fights every suit against you, keeps you out of jail and talks the fines down. When a road pays it in bonds or new stock, it keeps its margin in that paper. Hold the shares for their dividends, the bonds for their coupons, or sell the shares. Found it and run it from the Industry drawer. Award it any contract in the Construction drawer, new track, second tracks and steel, stations and other works, and changes of gauge, by choosing it as the contractor.',
    history: 'The Crédit Mobilier built the Union Pacific at enormous profit to its insiders, who bribed congressmen with its shares. The scandal broke in 1872.',
  },
  shipping: {
    title: 'Shipping lines',
    game: 'Steamboats, lake propellers, ocean steamers and ferries of your own, founded in the Industry drawer from a port. A line is a company. You pay in its capital, it buys its boats from its own treasury, pays its crews, coal, port dues, repairs, underwriters and agents, and pays you a dividend each June and December. It earns on the trade between the ports it calls at. Each port sends some of its freight and travelers by water to the others on the same waters, the larger and nearer the more, and a new line wins a share of it with its rates and the speed of its boats, up to what its fleet can carry. Where a railroad joins two ports it takes most of the travelers and much of the freight. Ferries carry a city\'s people across its river or harbor, more where a town lies across the water, fewer once a railroad bridge is up.',
    points: [
      'River lines run on one river system, such as the Ohio, Mississippi and Missouri together, with New Orleans at the far end, or else the Hudson, the Sacramento, the Columbia, the Thames. The Ohio runs low in late summer, and the northern rivers freeze.',
      'Lake lines run between the lake ports, and lie up from about December to March.',
      'Ocean lines run coastwise between the seaports or across to ports abroad. The Atlantic is wild in winter.',
      'Load is how full the fleet ran. A full fleet has room for another boat, while a half-empty one has too many boats or too few ports.',
      'Rates, pace, crews and care all count. Cut rates fill your boats at the other lines\' expense. Driving the boats hard makes more trips and bursts boilers. Cheap crews and patched boilers lose boats, and the papers name the owner.',
      'For insurance, the underwriters charge a share of the fleet\'s value each year and pay most of a lost boat\'s worth. River boats cost the most to insure.',
      'To finance a line, pay in more capital, or sell mortgage bonds on the fleet up to half its worth. Floating debt costs 10% a year, and past its limit the creditors seize and sell the fleet.',
      'Left to its officers, a line is reviewed twice a year. The president moves its ports toward the best profit (an able one trades a port for a better one), and the treasurer orders another boat when the fleet runs full and it would pay, borrowing on fleet bonds if the treasury is short, or sells the oldest boat when the fleet runs light. An empty office makes none of these calls. Set Running to You to keep them in your own hands.',
    ],
    history: 'Vanderbilt made his first fortune on Hudson and Long Island Sound steamboats and in the Nicaragua route to California before he bought a railroad. The Collins Line ran on mail subsidies and lost two great ships, and the Inman Line carried emigrants in iron screw steamers. On the western rivers a packet might pay for itself in a season and be gone in five years.',
  },
  industry: {
    title: 'Industrial works',
    game: 'Mines, mills, ranches, refineries and wharves of your own, founded from your pocket in the Industry drawer. The drawer opens on a list of every company on the map that is not a railroad, yours first, then those you hold shares in, the others on the Exchange, and the works in private hands, which their owners will sell outright. Open a row for its books and what you can do there, or click the name of one of yours for its page. What can go where depends on the town and the year, with collieries on the coal, oil wells in the oil country, ranches on the western plains, packing houses by the stockyards. A works sells some of what it makes in its own town, and the rest goes by boat in open season, and by rail to the towns that want it. It pays the railroads their charges, so its freight earns money for whichever roads carry it, and a town no railroad reaches sells little. Mills and refineries buy their stuff from the nearest town that has it, freight included. Prices follow the times. Iron and steel swing hardest, salt and flour hardly at all. Where the map has regional markets, coal, ore, iron and grain are bought and sold at the prices of the region they come from and go to, so a coal strike makes iron cost more, and iron makes rails cost more.',
    points: [
      'Under Work, shut it, run half time in a slump, full time, or push it with night shifts in a boom.',
      'Low wages save money but slow the hands and bring strikes, while high pay gets more out of them.',
      'Under Shipping, the cheapest way keeps the most for the works, and our roads first sends its freight over the railroads you run, so they earn it instead.',
      'Enlarge a works through four sizes, or sell it for its plant and a few years of what it earns. A buyer takes over its bonds.',
      'Where the map has regional markets, a works has a Plant tab with the improvements of its trade, such as Bessemer converters for a rolling mill or hot stoves for a furnace. Each comes in the year it reached that country, costs by the size of the works and shows how soon it should pay for itself. The rest of the trade buys them too, so goods made on old plant fetch a little less each year. A general manager writes to you when one is worth the money.',
      'The hands\' wages, hours, company houses and store, and safety each move their temper. Bitter hands turn out less, strike, have more accidents and in time form a lodge, which you can recognize, ignore or break with Pinkertons.',
      'A works can sell bonds through a banking house, on its plant before it has a record and on its earnings after. The money comes to you, and the coupons come out of the works each month and the principal falls due at the end of the term.',
      'Under Buys, a mill, furnace, refinery or packing house can take its stuff from your own works, coal from your colliery and pig iron from your furnace, an integrated system that keeps the money yours. Buy cheapest (yours when it lands as cheap as the market, freight and all), ours within 10% (yours unless it lands more than a tenth more costly), or always ours.',
      'By contract, a colliery, rolling mill, sawmill or quarry can contract to supply a railroad with coal, rails, ties or ballast, so many tons a year, at so much a ton, for a term of years. A road you do not run takes no more than it uses and pays no more than the going price. Your own road takes what you offer at what you ask, and asking much over the market is self-dealing. Tons the works fails to deliver it makes good with what the road pays over the contract buying them in the market, or a quarter of the price. Tons the road cannot use it still pays for, and sells off to the dealers at a loss.',
    ],
    history: 'The railroad barons were seldom only railroad men. Rockefeller built Standard Oil on refineries and the rates the roads gave him. Carnegie rolled rails for the Pennsylvania and bought Frick\'s coke ovens to feed his furnaces. Armour and Swift packed meat for the trunk lines to carry east, and the Scrantons and the Delaware and Hudson dug coal for their own cars.',
  },
  companies: {
    title: 'Industrial companies',
    game: 'Where the map has regional markets, each works you found belongs to a company, and so does each shipping line. The company has its own treasury. Sales come into it, and wages, coupons, new plant and new works are paid out of it. You are paid as its shareholders are, by a dividend each June and December, or by an extra dividend whenever the treasury can bear one.',
    points: [
      'A share is worth the company\'s treasury and works, less its bonds, over the shares out. It moves with the times, as what the works earn is most of it.',
      'When you found a works or a line, others may pay for some of its shares. They come in for one that should pay well, and stay away in a panic or from a man with a bad name.',
      'After half a year of accounts, private investors will buy your shares or new ones, a little under their worth. They ask a little over it to sell. You must keep more than half while they are your only market.',
      'A company worth $500,000 or more, with a tenth of its shares in other hands, is listed on the Exchange, under Companies in Markets. Anyone may buy it there, and you may sell as many of your shares as you like.',
      'One company can hold several works. Found or buy a works in a company you have, out of its treasury, or join two companies into one. Its president, treasurer and counsel then serve all of them, and each works keeps its own general manager, paid with its hands.',
      'Two companies joined keep one board. You choose who keeps each office, and the other man leaves with half a year\'s pay. One set of heads costs less than two, but a president spread over more than three or four works does less at each than he saves.',
      'Directors sit in proportion to the shares. Join into a company where other men hold a block and they have more of the board, and your part of the votes may fall to half or less. The barons join their own companies the same way.',
      'Money you pay in buys you new shares. Where every share is yours it changes nothing but the treasury.',
      'A treasury that runs out goes on notes at 10% a year. Past a limit its creditors take the works. In a panic they wait only half as long.',
      'Bonds a works cannot pay when they fall due are renewed for five years at a stiffer rate, if it earns well over its coupons. If it does not, the holders renew half and want the other half at once, on the company\'s notes. You hear of it a year ahead.',
      'The works of a failed company are for sale by its creditors for six months, for much less than they are worth. So are works that their owners have given up. The list in the Industry drawer has them under For Sale.',
    ],
    history: 'The ironmasters of the 1860s began as partners and moved to shares as furnaces and mills outgrew one man\'s purse. The Cambria Iron Company and the Pennsylvania Steel Company sold their stock among railroad men and Philadelphia investors long before industrial shares were common on the Exchange.',
  },
  companyVotes: {
    title: 'Who runs a company',
    game: 'The shareholders of a listed company meet once a year, and whoever carries the most votes runs it. Run a company and you set its output, its improvements, its officers and its dividends. Hold its shares without the chair and you have the dividends and the price.',
    points: [
      'Hold more than half the shares and nobody can put you out. If you do not run the company yet, you can take the chair at once.',
      'With less than half, you need the public. It votes some of its shares, mostly for the men in charge while the company earns and pays a dividend. A poor year, a bad name or a small holding of your own turns it against you.',
      'With a twentieth of the shares you can put up directors for the next meeting. A canvass before it brings some of the public to your side.',
      'The men who run most companies hold a block of the shares. They sell it for about a third over the market, and the chair goes with it. A baron asks more, unless he is short of money.',
      'If you run a company on less than half, a syndicate or a rival baron may start to buy into it. Buy more yourself, buy the syndicate out, canvass before the meeting, or give up the chair and keep the shares.',
      'Industrial shares can be bought on margin, sold short and left on order, as railroad shares can.',
    ],
    history: 'Most works of the 1860s were run by the few men who had put up the money, and their shares mostly changed hands in private. The Cambria Iron Company was rescued in the 1850s by a group of Philadelphia merchants who then ran it for decades. Industrial shares became common on the New York Exchange only in the 1890s, so the game is some years ahead of its time.',
  },
  baronCompanies: {
    title: 'Barons in industry',
    game: 'Where works belong to companies, the rival barons go into industry and shipping too. A baron founds a works in a town his roads reach, buys one that is for sale, takes a company from the men who run it, or puts boats on the water. He pays what you would pay, out of his own money, and sells the public its part.',
    points: [
      'A builder of railroads founds three companies at most, and other men one. Raiders take a few more from other owners. A man who never cared for such things stays out.',
      'How deep he borrows on them is a matter of temper. A company he cannot carry goes to its creditors like any other, and its works come up for sale.',
      'You can buy into his listed companies and vote him out, or pay him for his shares and take his chair. A man who is short of money asks little over the market.',
      'He can come for a company of yours if you run it on less than half its shares. He pays for that himself, and loses by it if he fails.',
      'A quarter of his dividends goes on his household.',
    ],
    history: 'Vanderbilt owned the Allaire Iron Works in New York while he bought railroads. Jim Fisk was president of the steamboats to Fall River, and liked to be called Admiral. John Murray Forbes and his partners had bought the ironworks at Mount Savage, which rolled rails in the 1840s.',
  },
  press: {
    title: 'The press',
    game: 'A newspaper man in your pay runs one story a month for a fee. A flattering profile raises your standing and takes a little off your notoriety. A campaign against a rival cools the public on his management at his roads\' meetings for a year and marks their shares down. A boom lifts a road\'s traffic by up to a tenth for eight months, most at first, and its shares give some back when it ends. A rumor that a road is short of money breaks its shares by about an eighth at once. Each story has a chance, from one in ten to one in four, of being traced to you, which costs notoriety and standing. When a story is traced, the other papers print that instead.',
    history: 'Jay Gould bought the New York World, and promoters of western roads paid for letters from settlers who had never seen the land. Rumors of refused paper were a standard weapon of the bears.',
  },
  merger: {
    title: 'Buying a road',
    game: 'Lease or buy another railroad and run it as part of yours. Its track, traffic and debts join your road\'s, and parallel lines between the same cities are merged into one. If you run the buying road you may give the joined road a new name, one of up to three made from the two, or one of your own. The price may be paid in treasury cash, in money raised on a new issue of the buyer\'s bonds, in the buyer\'s own shares, or in any mixture. Move the sliders, which always add to the whole, and lock any part to hold it while you move the others. Another road\'s board likes money better than paper.',
    history: 'Vanderbilt joined the New York Central and the Hudson River Railroad in 1869, making one line from New York to Buffalo.',
  },
  ownership: {
    title: 'Who owns it',
    game: 'The holders of the road\'s shares. Whoever votes the most shares at the annual meeting chooses the board, and the board chooses the officers.',
  },
  annualMeeting: {
    title: 'The annual meeting',
    game: 'Once a year the shareholders elect the board. Bring enough shares and proxies and the road is yours. Rivals buy and borrow votes too. On a road you run, the public turns against a president who holds little of its stock, and still more against one whose own firms have milked it, overcharged it through a construction company or taken its rebates. Take enough and a shareholders\' committee gathers proxies against you, and if you lose the chair the new board sues for what you took. The shareholders forget a little of it at each meeting.',
    history: 'Proxy fights and rival boards were common. In the Erie War of 1868 two boards met in two states, each with its own judge\'s order.',
  },
  officers: {
    title: 'Officers',
    game: 'Each post has its own choices, under its name. A vacant post\'s choices are yours, with no skill behind them, and its clerks work badly with no one over them, and an empty office costs the road a little revenue, running costs, track or credit, by the post (hover "vacant" to see what). Hire an officer and he makes them by his own lights and adds what he is good at. Overrule him too often and he resigns. Or take the post yourself. You draw the salary and learn the job month by month. The president sets rates, the dividend on par, and how much is spent drumming up business, which only firing him will change. The superintendent sets wages, working conditions and the rolling stock. The men\'s temper sinks fast and mends slowly. The chief engineer sets upkeep from 50% to 150% and safety. The treasurer borrows on short notes when the till is empty, advises calling in costly bonds, and may rob the safe or catch others robbing it. Counsel works within the legal budget. Every officer brings one to three traits, from his nature, his years in the business and his age, shown as tags beside his name. Hover one to see what it gives and what it costs. Some change a man year by year. Men who know of the back-room work on their road (the treasurer and president of cooked books, the treasurer, president and counsel of rebates, the engineer and treasurer of a construction company\'s contracts, counsel of a bought judge) matter to it. A man who has his price covers for it and keeps quiet if you cut him in, at half his salary again from your pocket. Leave him out and he may sell what he knows. An honest man or a churchman makes it harder to hide and may go to the papers. Cutting them in, you sound out only the men you judge likely to go along, and your judgment is sometimes wrong. A man wrongly approached turns it down and is likelier to talk, and one wrongly passed over resents it. A detective or an attorney on retainer sharpens the judgment, and each makes everyone in on it less likely to talk. Your works and shipping lines have officers of their own, under each one\'s Officers tab. There is a president who sells more and at better prices, a manager (a marine superintendent on a line) who runs it cheaper with fewer accidents, a treasurer and a counsel. An empty office there costs takings, working costs, more costly bonds or full-price claims. They are paid on the scale of the company. Each one hired takes an average man\'s pay off the wage or crew bill for the foremen and clerks he replaces, so a full slate of average men costs nothing and an able man pays for himself.',
    history: 'Towns and counties voted millions in bonds to bring a railroad through, and treasurers with the keys to the safe absconded often enough to be a stock figure in the papers.',
  },
  board: {
    title: 'The board of directors',
    game: 'Each board has nine seats and sits once a year, in the month of the annual meeting. If you run the road or hold 5% of it, you can put up your own directors and move to retire debt, repudiate it, convert it to stock, pay a special dividend, split the stock or reverse-split it, or offer for a connecting road. With five seats your motions carry, and with fewer, they may be voted down. Converting bonds offers the bondholders new shares for 10%, 20%, 35%, 50%, 75% or all of the debt, at 10% under the market. The interest stops for good, the stock is spread over more shares, and the price settles where the old stock and the bonds together were worth. Any bonds you hold, bought on the Street or lent as a director, come back to you as shares, and so do those of the barons and your construction company. Barons who hold the stock and none of the bonds vote against it. The shares must sell at $5 or better. A split gives three for two, two for one or three for one, so long as it leaves a share at $60 or better ($90, $120 and $180 before the split). The price falls to match and a little more, and the papers call it water. A reverse split does the opposite for a share selling under $25, with one new share for every two, five or ten, the price rising to match, and any odd shares left over bought from you for cash. A stock dividend is a split under another name. You hold more shares, each worth less, and your cost a share falls with them. Any road whose shares pass $400 splits on its own, two for one or more until they are back under, with no vote and no talk of water, and your holding doubles with each split and is worth what it was. A board you do not run pays a stock dividend on its own when a share earns $14 or more, so the best roads stay near par. Every share has a $100 face, and a split is a stock dividend in the old style. The new certificates say $100 too, so the dividend rate you set pays out on the larger number of shares. On a road you run, a cash dividend over 10% on par adds to your notoriety each half year. Over 12% it adds more and sours the legislatures where the road runs, and 15%, the most any board will declare, sours them faster and brings a Granger law nearer. A slate you put up earlier in the year is before the meeting already and costs nothing more to bring to the vote. While the board sits you may also canvass the shareholders for proxies, which brings more of the public to your side for the seats and the chair. You are called to each meeting when it sits, unless you untick that road\'s box (in its boardroom, or in the Meeting column of the Railroads list), and may decide each matter or leave it to your men, who stand for the seats they can win, call in costly bonds and split a high stock, and never repudiate or merge. The directors are elected first. Nothing else is taken up until you call the vote, and until then you may still put up a slate or canvass. On a road of your own with no baron holding stock and the shareholders content, the vote goes through unopposed as the meeting opens. A road that earns nothing is apt to throw out its sitting board for a baron with a block or an independent board. On a road you run, once the vote is in, you may spin off part of the line as a new company. Pick the stretches on a map, choose how many shares it issues, and every holder gets the same share of it as of the old road. A baron who holds 5% or more of the stock wins seats of his own, and one close enough to take the chair from you canvasses the proxies against you if he can afford it. Barons on the board vote against motions they dislike, such as any repudiation or split, and a merger touching a road they hold. Their seats count against you, and when your motion carries over them they may go to court and enjoin it for the year. Directors are chosen by cumulative voting, so a minority gets its share of the seats, up to four. Without a slate your men stand only for the seats they hold.',
    history: 'Cumulative voting, which lets a minority concentrate its votes on a few directors, spread through state law from Illinois in 1870.',
  },
  loans: {
    title: 'Personal loans',
    game: 'Your banker lends on your own note against your shares and possessions. Interest comes out of your cash each month. He lends half the value of your shares and six-tenths of your possessions, and charges more to a notorious man and when money is tight. If your security shrinks until the loan is 20% over what he would lend, he calls the difference and sells your shares and houses to get it.',
    history: 'Speculators of the day routinely pledged their stock for loans, and when prices broke in 1873 the banks sold the collateral and ruined many of them.',
  },
  claims: {
    title: 'Claims and your attorney',
    game: 'When a road, a company or a speculator owes you money and does not pay, whether a note it defaulted on, a pool that sold out under you or a sham you bought into, the claim comes to your desk. Sue it, and your attorney files for the whole sum for a fee of about a twentieth of it. In three to six months the court dismisses it, awards part, awards the whole with costs, or seizes the debtor\'s shares, stock or money worth more than the debt. A better attorney, a road\'s general counsel beside him and a detective\'s witnesses all improve the odds. A state cannot be sued. Or take what an arbitrator awards, about forty cents on the dollar, at once. Or forgive it, and society thinks better of you. You may put a claim off once. It comes back a month later, and then you must sue, settle or forgive. With no attorney, you can retain one right from the claim. The Attorney tile under Agents opens any claim still waiting. Your attorney also helps defend the suits brought against you.',
    history: 'Creditors of the Erie and the Credit Mobilier spent years in the courts. Receivers paid some of them in new stock, and the judges were often in somebody\'s pocket.',
  },
  running: {
    title: 'Running the line',
    game: 'Set the road\'s rates, dividend and spending on upkeep. High rates pay well at first, and worse as the trade drains away and the road\'s name with it.',
    points: [
      'Shippers get used to a price. Half of the trade that dear rates will cost you goes within about four months, and half of what cheap rates will bring takes a year to come',
      'A road\'s name with its shippers outlasts its rates. Six months of dear rates do half the harm, and it takes two years of fair ones to undo half of it',
      'A bad name costs little where the road is the only way out of town. Where another road or a boat can take the freight, it goes to the one that is cheaper and better liked, and that can take all your profit',
      'Half the cost of working a road stays whatever it carries, so trade that leaves hurts more than it saves',
      'Weigh other rates, under the president\'s choices, runs the road\'s traffic again at each rate, with the other roads holding theirs',
    ],
    history: 'A writer in Popular Science Monthly reckoned in May 1886 that about half the expenses of a railroad were to a considerable extent independent of the work it did, and that it was often better to do a large business at low rates than a smaller one at high rates. James J. Hill ran the Great Northern on that rule.',
  },
  schemes: {
    title: 'Schemes on the Street',
    game: 'Open a row in Markets and press the mask for its schemes. In a bull pool, you and the boys each put up the same money and push the price up for four months, then sell out on the public. Your half comes back to you, less what the selling knocks off, and a partner may sell out first. With painted tape, your brokers trade with each other for three months so the stock looks busy and climbs, at so much a month in commissions. In a bear raid, short of a stock already, you pay men to sell it and spread stories for three months, though a baron who runs the road may buy every share you offer. For a corner, once you hold 40% of the floating supply, call it, and the shorts must buy from you at your price, half again over the market and more. Unless the directors print shares, the Treasury sells gold or fresh supply turns up, and then the price falls a fifth with you holding it. Every scheme can be found out, which adds to your notoriety, though a detective makes that rarer. Only three at a time, and a corner in the same thing once a year. Railroads closely held, and bonds, cannot be worked. Wash sales are against the rules of the Board. If your painted tape comes out, the Governing Committee may suspend you for six months and fine you, and a second time expel you for three years. Out of the Board you deal only for cash, with no short sales, no margin and no schemes. From a road you run, the back room\'s Rate squeeze puts the rate on a staple up threefold so its price rises, or floods it so it falls, while the road gives up its earnings on that freight. In the Street tab, Lock up greenbacks draws a great sum out of the banks for two months. Money goes tight and every stock falls, so be short first. A man at the Treasury makes a gold corner likelier to hold. A rival road\'s back room can enjoin its dividend, and the shares fall a tenth when the Street hears. A baron may corner one of your roads. Print shares into his buying from its back room to break it. A baron who runs a road will print into your corner too, so it holds less often.',
    history: 'Pools were the Street\'s ordinary business until 1934. Vanderbilt cornered the Harlem twice, in 1863 and 1864. Gould and Fisk cornered gold in September 1869 until the Treasury sold four millions at noon on Black Friday. Painted tape, or wash sales, was an old trick of the pools. The Exchange forbade it on paper, and it went on regardless. Wash sales were forbidden by the Exchange\'s rules, and members caught at them were suspended or expelled. Drew, Fisk and Gould locked up greenbacks in the autumn of 1868 to break the market. The Erie printed a hundred thousand shares through convertible bonds into Vanderbilt\'s buying in March 1868. The Reading and the coal roads raised their rates to squeeze the anthracite trade, and the oil roads did the same to the Regions\' producers in 1872.',
  },
  speculators: {
    title: 'The Plungers',
    game: 'Speculators who live on the Exchange and want nothing from a road but its price. None ever holds a tenth of a railroad. Among the square ones, the value buyer takes what is cheap, the trend follower runs with the market and makes each swing bigger, the bear sells short what has run too far, and the floor trader scalps an eighth. The crooked ones pass for plain plungers until the papers name them, or your clerk on the wires tells you. They are pool operators, bear raiders, tape painters, cornerers, and promoters of companies with nothing behind them. To cross them, buy a stock a bear is short of until it is a third above where he sold, and he must buy at any price. Sell enough into a corner and it breaks, a quarter off in an afternoon. Call your own corner, and every plunger short of it settles with you. Join a pool when one asks you in, though the operator may sell out ahead of his partners. Subscribe to a flotation and sell before it is found out, if you can. Each man has a temper too, shown beside his game. Bold men stake big, cautious ones take profits early and cut losses fast, stubborn ones never sell at a loss, flash men spend their stake on living, silent ones are hard to find out, talkers are easy, pious ones sell their partners out, nervous ones run at a rumor, and a vengeful man you have cost money goes after what you hold. Hover a name for his story. Some are men of history, with their own habits. Jacob Little once escapes a squeeze by delivering shares converted from bonds, Henry Keep turns on Addison Jerome\'s pools, and a few who are carried out before their time come back with their debts paid. More of them come in with a boom, and the panics carry them out.',
    history: 'Jacob Little, the Great Bear, failed four times and paid every debt. Addison Jerome ran the Public Board until Michigan Southern broke him in 1857. Henry Keep, a poorhouse boy, made his name in pools. Leonard Jerome bought a racecourse with his winnings. Anthony Morse bought everything on margin and failed in April 1864. William Travers outlived them all on the floor.',
  },
  newsEdge: {
    title: 'The News Edge',
    game: 'Hire a source under Agents and he tells you, as each month opens, what it will bring, while there is still time to act. Couriers and a private wire bring the great events of history and the shocks on the Exchange a month before the papers. A telegraph clerk on the barons\' wires also tells you which baron means to raid or corner what this month, though he may change his mind, and the clerk may be caught, which costs you notoriety. A friend in the Treasury hears everything the clerk does and warns you of a panic the month it comes. Only a baron with friends among the politicians, the bankers or the speculators can find him.',
    history: 'Nathan Rothschild was said to have had the news of Waterloo by his own courier a day before the government. Gould leased telegraph lines and later bought Western Union. In the 1860s clerks were bribed to copy brokers\' wires, and the Associated Press guarded its dispatches for the same reason.',
  },
  shortSelling: {
    title: 'Selling Short',
    game: 'Sell what you do not own, borrowed through your broker, and buy it back later. If the price has fallen you keep the difference, and if it has risen you pay it. The broker holds what the sale brings and half as much again of your own money, charges 6% a year for the loan of the paper, and has you pay the dividends on it. Should the price run so far that your money no longer covers a quarter of the cost of buying back, he buys you in at once. A corner is run to do exactly that to the shorts. A new road, before it opens and through its first year of trains, is harder to sell short. Its stock is closely held, so the broker can borrow only a tenth of what the public holds, charges three times as much for the loan, and the insiders may call the stock in and run the price up on you. Its price follows the market, the contractors\' bills and the money panics, not the months of building, and once open it rests on what was paid in until its earnings say otherwise.',
    history: 'Daniel Drew, the great bear of the Street, is credited with the rhyme, "He that sells what isn\'t his\'n must buy it back or go to prison." Vanderbilt twice cornered the Harlem against the men who sold it short, in 1863 and 1864, and made them settle at his price.',
  },
  treasuryStock: {
    title: 'Treasury Stock',
    game: 'A road with cash to spare can buy its own shares back from the public, at a little over the market. Shares in its treasury are no longer outstanding. They have no vote at the annual meeting and draw no dividend, so every share left counts for a little more. The road can sell them again later through the brokers, more quietly and cheaply than a new issue. Shares are bought in only out of the cash in hand, never on credit.',
    history: 'English law forbade a company to buy its own shares after Trevor v. Whitworth in 1887. American courts mostly allowed it out of surplus, so long as creditors were not hurt. Mining companies kept blocks of treasury stock to sell for working capital, and railroad boards held shares taken back from defaulting subscribers to reissue when it suited them.',
  },
  office: {
    title: 'The Statistician\'s Office',
    game: 'Your fortune, the roads, the barons, the markets and the towns, and what each figure is made of. Click a line to open it and go on down. Net worth opens into your shares, one road, its freight, one lane between two towns, and what that lane paid and cost in one month. The path at the top takes you back up, and Set beside puts a road next to any other road, or a baron next to you. Click a column\'s name to rank the lines by it. Any underlined figure in the game opens here, on the page where it is made up. Press Keep to have a page in your atlas.',
    points: [
      'Traffic can be drawn along the lines of the map, in bands as wide as the tons that went over them. Red is what cost more to haul than it paid. Hover a band to see what makes it up',
      'The books say what went between two towns and not which way, so a band lies where shippers would send it at today\'s rates. Small lanes are lumped together and have no place on the map',
      'Your atlas holds up to 24 pages under names of your own. A page kept at the last month closed goes on with the months, and one kept at a time gone by stays there',
      'Copy table takes every line of a table, ready to paste into a spreadsheet',
      'What you own is counted as it stands today, and at the close of the month for months gone by',
      'What moved it takes your net worth from the start of the period to its end, by what each holding and each bill did to it',
      'Your holdings are kept month by month for a year or so, your cash for three years, and both by the year after that',
      'A company\'s books are its own. You have only your part of what it earns, and in your pocket only what it pays out',
      'Cost to haul is what running the trains for that traffic came to, with the wear they gave the track',
      'Keeping up the line and interest belong to the whole road, so no lane is charged with them',
      'A lane that costs more than it pays is losing you money at today\'s rates and expenses',
      'Lanes are kept month by month for three years and by the year after that, and only for the months you run the road',
      'Of a road that is not yours you have what it prints. A board can print more than it earned, and nothing here will tell you so',
      'A baron\'s fortune is known thing by thing only as it stands today. What it came to is kept each month for three years, and each December after that',
      'The markets are there where the map has regions. Prices are averages over the period, and what is in store is as last month left it',
      'The towns are counted at the end of each year',
    ],
    history: 'Charles Minard, a French engineer of roads and bridges, was drawing traffic on maps by 1845, in colored bands as wide as the number of travelers they carried. In the early 1870s Albert Fink of the Louisville and Nashville sorted his road\'s spending into seventy-five kinds and worked out from them what it cost to carry a ton a mile, treating each part of the line by itself. The government\'s Statistical Atlas of 1874 put the census into sixty large maps and charts, most of them in color.',
  },
  expenses: {
    title: 'Working expenses',
    game: 'Where the road\'s money goes, under the heads its annual report used. Open a head to see the wages, the goods bought and what they come to by the ton, the cord or the tie. Wages are the largest part on every road. Cutting them saves money but sours the men. Newer engines burn less fuel, steel rails need renewing far less often than iron, and yards and worker housing lower the running costs.',
    history: 'Roads reported to their shareholders under maintenance of way, motive power, maintenance of cars, conducting transportation and general expenses. By the 1880s wages took half or more of what American railroads spent to run, and fuel about a tenth.',
  },
  capital: {
    title: 'Capital',
    game: 'The shares and bonds the road has issued, and what they are worth. Watered stock, shares issued for nothing, dilutes the holders and raises your notoriety.',
    history: 'Daniel Drew printed new Erie shares faster than Vanderbilt could buy them in 1868, a trick the papers called watering the stock.',
  },
  pools: {
    title: 'Pools',
    game: 'Agreements among rival roads to share traffic or hold rates. A pool ends rate wars and raises earnings, but members cheat and pools break. Members charge the standard tariff, and a member who cuts its rates breaks the pool. In the South a pool of the whole region forms in 1875. It divides the traffic its members compete for by allotment, and a road that carries more than its part pays half the excess to those that carried less. Every January the allotments move toward what each road carried in the year, so a member who draws freight with secret rebates does well by it, until the inspectors read his waybills. Then he loses his deposit and is out for two years, with the others cutting rates against him.',
    history: 'The trunk lines formed pools on Chicago and New York traffic through the 1870s. The Interstate Commerce Act of 1887 made pooling illegal.',
  },
  freightSchemes: {
    title: 'Private terms on freight',
    game: 'The owner of a works can go to a railroad in secret and ask for part of its freight charges back. In return he sends that road all the freight it can carry for two years. Where a second road could carry it, he takes one road\'s letter to the other and lets them bid. You can do it with your own works from the Trade tab, and other owners come to your roads. A road answers by what the freight is worth to it and by what its owner is after. The posted tariff does not change, so nobody else is told.',
    points: ['A road in a rate war, short of traffic or pressed for its interest gives way soonest. A man who has given his word to a pool does not', 'Freight that fills trains every day is worth more to a road, and gets more back', 'The road that has your freight need only match another\'s letter to keep it', 'The works and the roads of a whole trade may agree to share out the freight, with no cutting of rates and a tenth back for the works', 'A drawback on top is part of what every other shipper pays, and it is far likelier to come out', 'When a bargain comes out it is off. It breaks up a pool the road was in, and the road that lost the freight remembers', 'From 1887 all of it is a crime'],
    history: 'Soon after the war the Lake Shore cut its rates for the Standard\'s refiners, who promised it about sixty carloads a day. In January 1872 the South Improvement Company was to give the Pennsylvania 45 percent of the oil going east and the Erie and the Central 27½ percent each. Its members would have had up to $1.06 a barrel back, and as much on every barrel that others shipped. The oil country found out within weeks, and the roads gave it up.',
  },
  holding: {
    title: 'Holding companies',
    game: 'A company that runs no trains and buys the control of roads that do. It bids for the block of shares a road\'s directors hold, at a premium, and takes the chair with it. While its bid is out you may bid higher, and either it raises you or the block is yours. It buys your shares too, and gives the most for the chair of a road you run. With a tenth of its own stock you are a partner. It then leaves your roads alone and goes after the road you name. If you are not, it may buy into a road of yours in the market, unless you hold the majority. When its money runs out it sells its roads one at a time, well under the market, to whoever comes first.',
    history: 'The Pennsylvania Railroad\'s officers had a charter for the Southern Railway Security Company in 1871 and bought into the roads from Richmond to Atlanta through it before the panic of 1873. The Richmond Terminal company gathered thousands of miles more on borrowed money and failed in 1892. J. P. Morgan made the Southern Railway out of what was left.',
  },
  morgan: {
    title: 'Mr. Morgan\'s terms',
    game: 'From the spring of 1892 a Southern road that falls into receivership stays there until J. P. Morgan makes a plan for it. His plans begin in June 1893. Each one asks so many dollars on every share, and a share nobody has paid on when his books close is canceled. The road\'s debt is cut to what it can carry, its bondholders take stock for the rest, and his trustees vote all the shares for five years, so you keep your stake and lose the chair, and they pay no dividends. In the meantime the shares sell at a discount, and anyone who buys them and pays the assessment has a part of what comes after. In June 1894 he joins his roads into the Southern Railway.',
    points: ['A bankrupt road put up for a foreclosure sale goes to the highest bidder and never reaches him', 'A road that stays out of receivership owes him nothing'],
    history: 'The Richmond Terminal\'s committees begged Morgan to take it on, and he refused until every one of them put its securities in his hands. His plan of May 1893 made one company of more than thirty. The Southern Railway opened its books in 1894 with about 4,400 miles, and he, Charles Lanier and George F. Baker voted its stock for years.',
  },
  crown: {
    title: 'The Crown',
    game: 'Prussia takes a seventh of the stock of a road it wants built, and promises the other shareholders three and a half percent a year. When the road earns less, the Crown makes up the dividend, so its shares sell and its bonds are trusted. In return the Crown votes its shares, for you while Berlin likes you and against you when it does not, and takes a third of what the road earns above five percent. After three years running of making up the dividend it may take over the management. You keep your shares and lose the chair.',
    points: ['The first three years of a guarantee are not counted against a road', 'From 1853 the railroad tax buys the Crown more shares each January, unless the chamber says otherwise', 'The King sells cheaply when he needs money, as he did before the war of 1866', 'To have a road back you must own most of the shares the Crown does not, have friends in Berlin, and repay what it laid out'],
    history: 'The Prussian railroad fund of 1842 paid for the guarantees that built the Cologne and Minden, the Lower Silesian and the Upper Silesian. August von der Heydt, minister of trade from 1848 to 1862, used them to bring one road after another under the state. In July 1865 the Cologne and Minden bought off the Crown\'s right to purchase it for thirteen million thalers, which paid for a war.',
  },
  calls: {
    title: 'Calls on shares',
    game: 'Railway shares were sold for a deposit, and the directors call for the rest as they need it. Whoever holds the share when a call is made owes it. Pay by the end of the month and each share is worth that much more. Give the shares up and the company cancels them, and keeps what was paid. A company that calls for money presses on its own price, because many holders sell to find it.',
    points: ['The price is for a share with this much paid on it', 'If you do not answer, the call is paid from your cash when there is enough, and the shares are given up when there is not'],
    history: 'British companies called for some forty million pounds in 1847 and over thirty in 1848, more than the country saved in a year. Families sold carriages and houses to meet them. The Brontë sisters held shares in Hudson\'s York and North Midland.',
  },
  committee: {
    title: 'Committees of inquiry',
    game: 'From the fall of Hudson in 1849 until the end of 1853 the shareholders of any company may ask for its books. A committee looks for dividends that were never earned and for what the chairman took for himself. If it sits on you, pay back what it finds, or stand on your dignity and let the shareholders vote. If you own shares in a rival\'s company you can move for a committee yourself. When his books are cooked he loses the chair and the shares fall. When they are true the shares rise.',
    points: ['Each company is examined once', 'More shares in your own hands make it harder to put you out', 'Money paid back goes to the company\'s treasury'],
    history: 'Robert Prance of the Stock Exchange asked one awkward question about share prices at York in February 1849, and by May Hudson had left every chair. The committees found that he had paid dividends out of capital, sold his own iron to his own companies and kept money meant for landowners. Quilter and Ball\'s accountants did the same for the Eastern Counties, and companies were made to show audited accounts from then on.',
  },
  idleActs: {
    title: 'Acts in hand',
    game: 'Parliament passed far more lines in the Mania than anybody could pay for. A company that holds one of these Acts can begin the line at once, with no bill and no wait. Lines that were begun and left cost less to finish. From August 1850 a company may give an Act up and have its deposits back, and may sell it for little. An Act nobody uses or gives up runs out at the end of 1853, and the landowners then claim against the company.',
    points: ['Buying an Act saves the bill and the months before a committee', 'The Acts are for the lines that were really passed and mostly never built, or built years later'],
    history: 'Parliament authorized some nine and a half thousand miles between 1844 and 1847, and about a third was never built. The Abandonment of Railways Act of 1850 let companies walk away with the consent of three fifths of their shareholders.',
  },
  treaties: {
    title: 'Treaties',
    game: 'Two companies that could carry the same traffic can agree what part of it each is to have. Whoever carries more than its part pays half of the excess to the others, so nothing is won by cutting. Members keep to the full tariff. When you have carried more than your part for two years, send for an arbitrator, who goes by what each has carried. You may also agree to shut a third company out, and refuse to hand traffic to it. That works well until it is in the newspapers.',
    points: ['Give six months\' notice to leave in good standing', 'Break a treaty and the others cut their rates and sign nothing with you for three years', 'Building into a town that is another company\'s alone breaks a treaty with it, and it cuts its rates', 'Cutting below the tariff, or paying secret rebates, is a breach if it is found out'],
    history: 'Mark Huish of the North Western brought four companies to Euston Square in 1850 to keep traffic from the Great Northern. The Octuple Agreement of 1851 divided the traffic to Yorkshire and Scotland, with Gladstone as arbitrator, and his award of 1857 ran for fourteen years. The courts would not enforce most of these papers and nobody was surprised.',
  },
  runningPowers: {
    title: 'Running powers',
    game: 'Run your trains on over another company\'s rails, and reach a town without building to it. The owner takes a part of what they earn on the way, and often a least sum each year. If the owner refuses, or asks too much, a bill in Parliament can force the line open on easier terms, and makes an enemy. An agreement is for seven years, and each renewal costs more, until it is cheaper to build your own way in. Companies in the Clearing House pass traffic between them more easily, and more of it comes to them.',
    points: ['Your trains must be able to use the rails, so the gauge has to suit', 'Men you help into the Commons at a general election vote for your bills', 'Other companies may ask for powers over your line, and may go to Parliament if you refuse'],
    history: 'The Midland ran into King\'s Cross over the Great Northern from February 1858, and its coal trains waited in sidings for days. In 1862 it was turned out of the yards. Its own line to St. Pancras opened in 1868. The North Western gave it the same treatment on the way to Scotland, and the Midland built from Settle to Carlisle.',
  },
  contractLines: {
    title: 'Contractors\' lines',
    game: 'A board that has its Act and no money lets the whole line to a contractor, who finds the money and is paid in new shares at their face. Your construction company can take such a line. It pays the men every month, from its own treasury and then from your cash, and the board hands over shares as the work goes on. A tenth is kept back until the trains run. The shares lie in your construction company, to keep for the dividends, to sell, or to borrow on.',
    points: ['The board gives more shares when its price is low, but a big holding is slow to sell', 'Go three months without paying the men and you lose the line and what was kept back', 'If the company goes to a receiver you keep only the shares you have had', 'Nobody builds for shares after May 1866'],
    history: 'Between 1850 and 1866 contractors built and paid for a great part of the branch lines of Britain. Thomas Brassey, Morton Peto, Thomas Savin and David Davies took shares and debentures, borrowed on them, and built the next line with the loan. Brassey was careful whose shares he took, and died the richest of them.',
  },
  lloyds: {
    title: 'Lloyd\'s bonds',
    game: 'A company may not borrow past the limit in its Act. It may admit under its seal that it owes money for work done, and somebody may buy the admission. While your road has a line building you can sell these up to three quarters of the work in hand, at a discount, whatever its debentures stand at. They cost 6% a year and are not in the published accounts. When the finance companies fail in May 1866 the holders want all of it back in five months.',
    points: ['Give the holders debentures instead, if the charter has room for them', 'What the treasury cannot pay becomes floating debt, and too much of that brings a receiver'],
    history: 'John Horatio Lloyd, a parliamentary barrister, gave his opinion about 1860 that such an acknowledgment was not a loan. The courts agreed with him. When the London, Chatham and Dover failed in 1866 nobody could say how much of its paper was of this kind, and the shareholders\' committee gave up trying.',
  },
  termini: {
    title: 'London termini',
    game: 'Every company has its own station in London, and most of them were stopped at the edge of the town. A terminus near the West End or the City takes passengers from the companies that have none so near, so what one gains the others lose. History opens the great stations on their dates. For a road of yours you choose the ground and pay for it as it is built.',
    points: ['Victoria and Charing Cross are best for the West End, Cannon Street and Moorgate Street for the City, and a road with one of each does best', 'A busy Underground stop at the door makes up for a poor place', 'Until 1859 Parliament keeps the railways out of the middle of the town', 'There is room for only one or two companies at each place, and ground costs more every year'],
    history: 'A Royal Commission of 1846 drew a ring round the middle of London and advised that no railway should cross it. For fourteen years none did. Then in eight years came Victoria, Charing Cross, Ludgate Hill, Broad Street, Cannon Street and St. Pancras, which cost more than the lines that led to them and turned out perhaps fifty thousand people.',
  },
  underground: {
    title: 'The Underground',
    game: 'The frame in the North Sea is London on a larger scale. A line there runs from stop to stop, and earns by its passengers. People go from every stop to every other that the lines join, so each new stop brings riders to all the rest. A railroad that comes into London can build there from its own build panel, and you can found a company to do nothing else.',
    points: ['The first miles to the City pay best. Suburbs are cheap to reach and slow to fill', 'Under the City a mile costs six times what it does through market gardens', 'Main line termini at a stop bring it more passengers', 'Where riders must change from one company to another, a fifth of them take the omnibus'],
    history: 'The Metropolitan opened on January 10, 1863, and carried nine and a half million people in its first year behind engines that were meant to make no smoke. The District built the southern half of the circle and was ruined by it. Watkin and Forbes, who had the two halves, took until 1884 to join them.',
  },
  tubes: {
    title: 'Tubes and electricity',
    game: 'From 1886 a line under London can be a tube, dug through the clay from stop to stop at one price wherever it goes, and from 1890 every new line there is electric. Nine more stops come on the map in 1884 that only a tube can reach. Once the Central London opens in 1900 fewer people every year will ride behind steam, so a company with old tunnels must go electric or empty.',
    points: ['Three tubes have their Acts and no money in September 1900. Buy them and a company is floated in April 1902 with you in the chair, to dig where you like. Leave them and Mr. Yerkes has them', 'Electric trams and then motor omnibuses take a quarter of everybody\'s riders by 1909', 'From July 1911 a company with a quarter of London\'s riders can buy the General\'s omnibuses, which then feed its lines'],
    history: 'Charles Yerkes raised eighteen million pounds, most of it in America, for three tubes, a power station at Chelsea and the electric District. He told the subscribers that the tubes would carry a hundred and forty-five million people a year. In their first they carried half that. He had died before one was open, and his notes nearly took his bankers with them in 1908. What saved the company was buying the omnibuses in 1912.',
  },
  railwaymen: {
    title: 'The railwaymen',
    game: 'Three times the men put a question to you, for every company you run at once. In August 1900 it is the Taff Vale alone, if it is yours. In October 1907 all grades ask for shorter hours and for somebody to talk to. In August 1911 every line in the country stops for two days.',
    points: ['A recognized union costs a rise in pay and strikes half as often, so long as you keep its pay up', 'Say nothing and your general managers do what the others did', 'While the law lets a company sue a union, from July 1901 to December 1906, men strike half as often', 'Every company may put 4% on its rates in July 1913'],
    history: 'The Taff Vale\'s manager won twenty-three thousand pounds from the union in 1901, and so gave the unions a reason to pay for a Labour party, which had the law changed in 1906. The North Eastern had dealt with the union since the nineties. The rest would not be in the same room with it until after the strike of 1911, which lasted from a Thursday night to a Saturday.',
  },
  tunnel: {
    title: 'The Channel Tunnel',
    game: 'If the South Eastern is yours, a bill for a tunnel to France comes up in May 1888 and again in February 1907. You may put it to the vote as it is, or give the members lunch in the workings first. If it passes, the engineers bring you the drawings for the English half with the other great works.',
    points: ['The House is likelier to pass it with railway men of yours in it', 'It costs seven millions at the prices of 1848, and more when the sea finds a crack', 'It brings the South Eastern a sixth more passengers and more goods still, and a little to any line of yours that comes to London from elsewhere'],
    history: 'Watkin\'s company bored more than a mile out from Shakespeare Cliff in 1881 and 1882, until the War Office took fright. He brought his bill back until he was too ill to. In 1907 the Government opposed a new one before it could be read. The boring is still there, and mostly dry.',
  },
  commission: {
    title: 'The Railway Commission',
    game: 'From July 1873 three commissioners hear anyone with a complaint about a rate. The more a company of yours charges over the usual tariff, the sooner somebody complains and the likelier they are to be believed. Come to terms and your rates drop a little for a year. Send counsel and you may win. You can go to them yourself, to make a neighbor that competes with you take your traffic through at one rate.',
    points: ['Leave a complaint alone and it is heard without you', 'On New Year\'s Day 1893 new maximums come in, and you may put your rates up', 'In August 1894 every rate goes back to what it was on the last day of 1892, and may not pass it again', 'Whatever you charge on that last day of 1892 is what you live with, so look at it before then', 'You can ask leave to charge more, and may get it when prices have risen'],
    history: 'The Act of 1888 made every company write out its rates afresh, millions of them. The Board of Trade took five years over the maximums. When they began the companies charged the most they could, meaning to come down later, and there was such an outcry that Parliament fixed charges where they had been. Prices began to rise soon after. The companies ran bigger trains, paid smaller dividends, and never got their freedom back.',
  },
  blockBrake: {
    title: 'Block, lock and brake',
    game: 'By the block only one train may be on a length of line at a time. The lock ties the signals to the points, so that neither can say what the other does not. The brake goes on by itself when a train comes in two. A line fitted from end to end has far fewer collisions, and fewer wrecks of other kinds. You can fit yours at any time from 1870.',
    points: ['The law makes everyone fit in the end, in 1889 if not sooner, and it costs a third more when every company wants it at once', 'From then the company may borrow for it, whatever its debentures stand at', 'When the time is up the Board of Trade fines whoever is behind'],
    history: 'The inspectors of the Board of Trade asked for all three after every accident for twenty years, and could only ask. In June 1889 ten carriages full of Sunday school children ran back down a hill near Armagh into the train behind. The Regulation of Railways Act was law by the end of August.',
  },
  greatWorks: {
    title: 'Great works',
    game: 'The largest things the companies ever built. History builds them on their dates. Where the company is yours, the engineers bring you the drawings and it is for you to say. The Sheffield company may have its own line to London from March 1893, and the Midland one over the fells to Carlisle, the North British a bridge over the Tay, the Great Western a tunnel under the Severn. Four companies between them can have the Forth Bridge.',
    points: ['The money goes out of the treasury month by month, for years', 'What is dug through a hill or under a river costs more than the engineers say', 'A bridge in place of a boat wins back the traffic the boat was losing', 'The cheap bridge over the Tay is cheap for a reason', 'You can give a work up, and lose what was spent'],
    history: 'The Settle and Carlisle cost three and a half millions, half as much again as the estimate, after the Midland had begged Parliament to let it off. The Tay Bridge stood for nineteen months. The Severn Tunnel was drowned three times. The Forth Bridge was built by men who had seen the Tay, and is still there.',
  },
  coalDocks: {
    title: 'Coal docks',
    game: 'Each stretch of coast ships so much coal in a year, more every year, and its docks share it by their room. Whoever owns a dock is paid for every ton over it, whoever brought it down. A new dock takes from the old ones and draws coal to its port, so a company with a dock of its own can break a rival\'s hold on a coalfield.',
    points: ['A line of yours must reach the port', 'A dock on a coast with room to spare fills slowly', 'The company worst hurt cuts its rates for a year or so', 'History opens Penarth, Tyne Dock, the Alexandra Dock at Hull, Barry and Immingham, unless the company is yours'],
    history: 'The Rhondda coal owners waited days for a berth at the Marquess of Bute\'s docks in Cardiff. In 1884 they got an Act for their own dock at Barry, with a railway to it, and opened it in 1889. Within twelve years it was shipping nearly as much as Cardiff, and paying ten percent. The Taff Vale\'s dividend never recovered. At Hull the same thing was tried against the North Eastern, and nearly ruined everybody who tried it.',
  },
  raceNorth: {
    title: 'The races to the North',
    game: 'In the summers of 1888 and 1895 the companies of the East Coast and the West Coast race from London to Scotland. Run one of them and you say whether it races, keeps to time, or proposes that everyone stop. The side that wins has more passengers for a year, and the other fewer. Run none of them and the club will take your bet.',
    points: ['The East Coast is the Great Northern, the North Eastern and the North British', 'The West Coast is the North Western and the Caledonian', 'A racing train may leave the road, less often on a line with the block and the brake'],
    history: 'On the last night of the race of 1895 the West Coast train ran five hundred and forty miles from Euston to Aberdeen in five hundred and twelve minutes. A year later a night express came off a curve at Preston, taken at four times the speed allowed, and the companies agreed to go slower. They kept the bargain until 1932.',
  },
  barings: {
    title: 'The guarantee for Barings',
    game: 'In November 1890 the Governor of the Bank of England asks the great houses to stand behind Baring Brothers until it is wound up. If you are worth half a million he asks you. Sign, and your banker counts the sum against you for four years. The City thinks better of you for it, and he charges you a little less from then on.',
    points: ['You may sign for a quarter of what you are worth', 'The paper goes back to the Bank within the month'],
    history: 'Barings had underwritten the Buenos Ayres water works and could not sell the shares. William Lidderdale borrowed three millions in gold from the Bank of France, and had seven millions promised in a day and seventeen by the end of the week. Not a pound of it was ever called for. The guarantors were let off at the end of 1894.',
  },
  financeCompanies: {
    title: 'Finance companies',
    game: 'From May 1863 a finance company will lend you up to three quarters of what your shares are worth, where a banker stops at half. It counts the shares your construction company was paid in as well. If prices fall it calls for a part, and sells your shares if you cannot find it. In May 1866 it stops payment, and its liquidator wants the whole within two months. The finance companies\' own shares are on the Exchange, with a small part of each paid up. When one fails its holders are called on for the rest.',
    history: 'The International Financial Society and the General Credit were founded in 1863 on the model of the Pereires\' Crédit Mobilier, and a dozen others followed. They lived by lending on railway shares and contractors\' bills. Overend, Gurney and Company, the greatest bill house in London, had been doing the same in secret since 1857. It sold itself to the public in July 1865 and stopped payment on May 10, 1866. Its shareholders had paid 15 pounds on each share and were made to pay 25 more.',
  },
  founders: {
    title: 'The founders\' years',
    game: 'From June 1870 to October 1873 you can let a whole new line to a general contractor. He asks 60% more than local contractors, and takes all of it in new shares at par, so no cash leaves the treasury. He sells the shares as he gets them, which presses on the price, and your part of the votes shrinks with every one. The track he leaves is poor. While the fever lasts the public overpays for any road that has not opened yet, and after the crash it will hardly have one as a gift. In March 1873 a commission reads the contracts you signed. In October the contractors fail, and what they have not finished must be built for cash.',
    history: 'Prussia founded more joint-stock companies in 1871, 1872 and 1873 than in the whole century before. Bethel Henry Strousberg had shown them how a railroad could be built without money. The shares of the companies founded in those years lost about half their value in twelve months.',
  },
  purchase: {
    title: 'The state buys the railroads',
    game: 'From the summer of 1879 the minister, Maybach, writes to the private railroads of Prussia in groups, and offers their shareholders four percent consols. He pays by the dividend, last year\'s before the rest, and marks a road down for worn track. A sale needs two thirds of the votes, so more than a third of the shares can stop it. Then the chamber must vote the money. If the bill is beaten no letters go out until after the next election, and the next bill has every road in it that is due.',
    points: ['A road with a letter out rises toward the offer, so shares bought early can be sold to the state', 'Bismarck has staked himself on the bill, so your moves on it count for half, and the same move made again for half of that', 'What the chamber thinks of you, what the public thinks, and who sits in it all count before the first speech', 'A road that refuses while the state buys the rest loses up to a tenth of its traffic', 'From 1887 a bill that passes takes roads over thirty years old whether they like it or not', 'Private railroads last if more than half of Prussia\'s private miles of 1879 are private at the end of 1889. The game then goes on to August 1914, and ends in 1889 if they are not'],
    history: 'The first act passed on December 20, 1879, by 216 votes to 160 in the lower house and 60 to 31 in the upper. It bought four companies and more than two thousand miles for over a thousand million marks. By 1887 hardly a main line in Prussia was left in private hands. No purchase bill was ever beaten.',
  },
  syndicates: {
    title: 'The syndicates',
    game: 'From February 1893 one office at Essen sells the coal of the Ruhr, and from March 1904 one at Düsseldorf sells the rails and beams of the steel mills. A works of yours that joins gets a quota, and the office pays it a steady price a little over the usual one. In slack trade the office calls for only a part of each quota and holds the price. A works that stays out sells all it can make, for less than the open price when trade is poor and for a little more when it is good.',
    points: ['Coal that goes to a works of your own is outside the quota', 'A works that joins in the first half year gets a quota of nine tenths of what it can make, and three quarters later', 'Once a year you can ask for a bigger quota', 'The coal contract can be left in January 1904, and the steel contract in July 1907 and July 1912'],
    history: 'Ninety-eight mining companies signed the coal contract of 1893, under Emil Kirdorf of Gelsenkirchen. By 1913 the office sold more than nine tenths of all Ruhr coal. The steel works, which owned pits, stayed out of it until 1903 and had their own Steelworks Union a year later. German courts held such contracts lawful, and the Reichstag looked into them and left them alone.',
  },
  lightRailways: {
    title: 'Light railways',
    game: 'The Prussian law of 1892 lets you lay a line of local interest out of any Prussian town that has a railroad, with the leave of the district and none of the rules for main lines. The district and the province pay a part of the cost, from April 1895 the state pays another, and you pay the rest from your own purse. It pays you a modest dividend, and its milk, beets and passengers go on to the railroads at the junction, which is where the money is.',
    points: ['You have the first four percent on your part, and share what is over with the public', 'Each year it brings the railroads there about a sixth of what it cost in trade, or a tenth if it is narrow', 'A narrow line costs little more than half as much', 'It takes three years for the villages to get used to it', 'The friendlier Berlin is, the more the public pays', 'The district will take one off your hands for four fifths of what you put in'],
    history: 'The law of July 28, 1892 was the work of Maybach\'s successor, Karl von Thielen. Friedrich Lenz of Stettin built some twenty-five hundred miles under it in twenty years, with money from the Berliner Handels-Gesellschaft. Many of the lines barely covered their coal, and the squires whose fields they crossed thought them well worth the subsidy.',
  },
  abroad: {
    title: 'Railroads abroad',
    game: 'German banks bring out the shares of railroads abroad in Berlin, and you can subscribe at the issue price for a few months and deal in them afterward. The dividend rests on a promise by the government whose country the line crosses, and the price moves with wars, revolutions and what is left in the treasury there. When the Sultan\'s terms are open, a man with ℳ300,000 or more of Anatolian shares is asked how hard to press him.',
    points: ['A better guarantee adds to the dividend for good, and to the price', 'A gift is surer than an ambassador, and worse when it comes out', 'A road of yours with the Deutsche Bank or the Disconto-Gesellschaft gets you shares below the issue price, and more of them'],
    history: 'Georg von Siemens of the Deutsche Bank took the Anatolian concession in October 1888 and reached Angora at the end of 1892. The Sultan promised a yearly sum on every kilometer, secured on the tithes of the provinces, and it was paid. Venezuela\'s promise was not, and German, British and Italian warships blockaded its ports in the winter of 1902. The Baghdad line had two gaps in the Taurus mountains when the war came.',
  },
  houseBanks: {
    title: 'House banks',
    game: 'From 1890 a road you run can take one of five great banks as its house bank. Its bonds then sell at a lower rate, and the bank votes the shares its customers have left with it, for you. Its friends among the barons leave the road alone. It costs a yearly fee, and it looks at the dividend each January and July. After three poor half years, or if your name gets too bad, it gives the road up and votes against you for a year.',
    points: ['Each bank opens a door of its own, in Anatolia, overseas, in light railways or in the syndicates', 'A road that parts from its bank waits two years for another', 'No bank takes a road that did not earn its interest last half year'],
    history: 'German shares were mostly to bearer, and lay in the vaults of the banks, which voted them at general meetings. By 1913 the directors of the Berlin banks sat on hundreds of boards of other companies. Rudolf Hilferding wrote a thick book in 1910 to say that six of them held the whole of German industry in their hands.',
  },
  electricRoads: {
    title: 'Electric cars',
    game: 'From August 1904 a road of yours in Japan can put up wires. Cars every few minutes bring more fares and cost less to run, and carry a little less freight. The gain is greatest on a short line out of a great city. A new company can be founded as an electric road from the start. It may lay its line beside the state\'s own, and from April 1905 it may use the wide gauge. The company can also put its money into what stands along the line.',
    points: ['A power house sells light to a town', 'Houses are sold on installments over four years, and the people in them ride for good', 'A resort, a ball ground and a store in the terminus fill the cars when nobody is going to work', 'All of it is booked as the road\'s local business, and rises with prices', 'It takes two years for people to have the habit of a place', 'Houses go up outside any town on the line but the great city it runs from'],
    history: 'The Hanshin opened between Osaka and Kobe on April 12, 1905, beside the government\'s trains, under a law meant for streetcars. The Minoo Arima bought the fields along its line before it opened, and sold them as houses with gardens in the summer of 1910. Its bath at Takarazuka followed in 1911 and the girls\' opera in 1914. By 1929 it had a department store of eight floors over its terminus, and every private railroad in Japan has been arranged in that way since.',
  },
  earthquake: {
    title: 'The earthquake',
    game: 'On September 1, 1923 any road with line near Tokyo or Yokohama has a part of it thrown down. Its Property tab says how much, and the board can mend it slowly, steadily or in a rush. What stood beside a line in the two burned cities is shut for nine months. You are asked once what your trains are for that month.',
    points: ['Free trains are paid for by your roads, and a gift by you', 'All hands to the line mends some of it at once', 'Electric roads out of Tokyo gain up to three tenths more local business over the next five years, as people move out along them', 'From September 1925 an electric road may dig a line under a city of a million and a half'],
    history: 'More than a hundred thousand people died, most of them in the fires, and several thousand Koreans were murdered on a rumor. The Tokaido line was whole again on October 28. In 1920 about a third of the people of greater Tokyo lived outside the old city, and by 1930 well over half of them did.',
  },
  buses: {
    title: 'Buses',
    game: 'From January 1924 buses run on the highways beside every railroad in Japan and take some of its short trips, more each year. A steam road loses more than an electric one. Your road can put on buses of its own from its Property tab, one highway at a time.',
    points: ['A road with its own buses on every highway keeps four fifths of what it would have lost', 'They bring a little more business to its stations', 'Long journeys are hardly touched, and parcels a little', 'Other companies see to theirs from 1926'],
    history: 'Tokyo put eight hundred Ford trucks into service after the earthquake, and there were buses in every town within five years. The motor traffic law of April 1931 gave out one license to a highway, as a rule to the railroad.',
  },
  bankPanic: {
    title: 'The bank panic of 1927',
    game: 'In March 1927 a minister says that a bank has failed, and people line up at all of them. You have a month to say what is to be done with your money and your roads\'. In April a good many banks shut. If yours is one of them, about a third of your cash and of your roads\' treasuries is shut up in it, and a part of that comes back in December.',
    points: ['Moving it to one of the big five costs a little and is safe', 'Paying in where the crowd can see is a wager on the bank, and on your name', 'Money is short for months afterward, and cheap for electric roads after that'],
    history: 'Thirty-seven banks stopped, among them the Bank of Taiwan and the Fifteenth, which was the bank of the peers. The savings of the country went to five large banks and stayed there.',
  },
  familyHouse: {
    title: 'A house of your own',
    game: 'From October 1909, with two railroads and enough shares, you may put your railroad shares under a company that you own. Your roads then buy their coal and copper together and save a little on running costs. You can sell up to nearly half of the house to strangers, who have no vote in your roads, and the bank will lend on the rest.',
    points: ['What the strangers hold rises and falls with the shares, and takes its part of each half year\'s dividends', 'You get less than it is worth when you sell a part, and pay more to have it back', 'When the shares fall the bank asks for money back each month', 'The Yasuda and Toho Electric Power have houses as well, and buy roads through them'],
    history: 'Mitsui Gomei was founded in October 1909. Mitsubishi, Sumitomo and Yasuda had their own, and lesser men had lesser ones. The occupation broke them up from 1946.',
  },
  warControls: {
    title: 'The war economy',
    game: 'From July 1937 the state takes business in hand. Gasoline goes first, so the buses stop and the trains are fuller every year. In September 1939 fares are stopped where they stand while other prices go on up. The Politics drawer says how full the trains are and what a fare is worth.',
    points: ['From April 1939 no company may pay more than ten percent on the par of its shares, and from October 1940 eight', 'From August 1941 there is no steel, so no new line and nothing beside one', 'Track and cars wear out faster than money can mend them', 'The state takes the lines under Tokyo in July 1941 and the power houses in April 1942, and pays about what they cost', 'Stores, theaters and ball grounds bring in less and less', 'Each December from 1941 to 1944 a part of your cash goes into war bonds that pay three and a half percent and may not be sold'],
    history: 'The National Mobilization Law of April 1938 let the cabinet order anything it liked without the Diet. Passengers on the private railroads about doubled between 1936 and 1944. The bonds were paid in the end, in yen that had lost ninety-nine parts in a hundred of what they bought.',
  },
  warOrders: {
    title: 'Orders from the ministry',
    game: 'From August 1938 the Railway Ministry may put two companies together. Each private road of yours gets a letter in time, with the name of the other. You can go in with them, offer to take them in, or say no. From August 1943 the state also takes lines that it needs for the war, and pays for them in bonds that may not be sold.',
    points: ['The larger your road is beside the other, the likelier you are to be let take it in', 'A road that says no gets no rails that year and is asked again in twelve months. The oftener it has said no, the likelier it is to be left alone', 'From January 1944 a refusal that fails ends in an order, at a worse price', 'The state wants roads on its own gauge, at least twenty-five miles long', 'A friendly Diet and a good lobbyist raise your odds, and a bad name lowers them'],
    history: 'Between 1938 and 1944 the private railroads round Tokyo and Osaka were made into a few large ones. Tsutsumi Yasujiro of the Musashino would not sell, and the Hanshin, the Tobu and the Keisei kept their names too. The state bought twenty-two lines in 1943 and 1944. Their owners were told that they would have them back.',
  },
  airRaids: {
    title: 'The raids',
    game: 'In July 1944 you are asked what to do before the airplanes come. From March to August 1945 the cities burn on the dates they did. A road loses line and cars with the towns at each end, what stood beside it there is gone, and the towns lose their people. Your works in them lose most of what was inside.',
    points: ['Spreading the cars about saves two fifths of what a road would lose', 'Looking after the people saves nothing in the books, and is remembered', 'The board of a road mends it as well as it can, from its Property tab'],
    history: 'Sixty-seven cities were burned, and Hiroshima and Nagasaki were destroyed by atomic bombs. The number most often given for the dead is about three hundred and thirty thousand, and some counts are much higher. Eight and a half million people lost their homes or left them. The trains ran on nearly every line on the day of the surrender.',
  },
  branchLines: {
    title: 'The state\'s branch lines',
    game: 'From July 1908 the lines the state means to build to a town on a road of yours are listed with their dates. A gift to the chest of the Seiyukai, and a word about one of them, may have it opened up to two years sooner. Its trains bring your road what they carry.',
    points: ['The gift is spent whatever comes of it', 'A friendly Diet and a good lobbyist raise the odds, and a bad name lowers them', 'The party hears you once a year', 'If the wide gauge is carried, the new local lines wait four years'],
    history: 'It was called drawing water to one\'s own field. Hara Takashi built the Seiyukai\'s majority on it, first at the Home Ministry and then as prime minister. In Iwate the Ofunato line goes round three sides of a mountain, and is called the kettle hanger. The construction law of April 1922 listed a hundred and forty-nine lines, and some of them were still being built in the 1970s.',
  },
  wantedLines: {
    title: 'The nation\'s lines',
    game: 'From June 1892 a law keeps a list of lines for the state, and no company may build along one without the Diet\'s leave. Ask for a line for a road of yours, and if the Diet agrees, the governors along it make no trouble and the state keeps off. Begin within three years and finish within eight, or the state takes up what is left.',
    points: ['A friendly Diet and a good lobbyist raise the odds, and a bad name lowers them', 'After a refusal the Diet will not hear of the same line for a year', 'A line the state is about to open cannot be asked for', 'What a road builds it keeps, until 1906 at any rate'],
    history: 'The Railway Construction Law named thirty-three lines, nine of them for the first twelve years, with sixty million yen of bonds. A Railway Council of officials, members and soldiers fixed the order, and the deputy chief of the General Staff was its first chairman. The Hokuetsu built one of the nine by an act of its own.',
  },
  staff: {
    title: 'The General Staff',
    game: 'When a war is looked for, the Staff in Berlin draws up a timetable for every army corps and grades the lines on it, from A, ready, to D, which will jam. Second track, good order and bridges in place of ferries raise a grade, and the state pays a quarter of the cost of second track on the miles it needs. When the army mobilizes, ordinary trains stop for some weeks, the army pays a fixed rate below what you would have earned, and the track wears.',
    points: ['A road that is on time makes you friends in Berlin and raises your standing', 'A road that jams is paid half, and Berlin remembers it', 'Putting the army first helps a poor line through. Keeping trade moving earns more and risks a jam'],
    history: 'Moltke had studied railroads since 1843 and held stock in one. In 1866 five lines carried nearly two hundred thousand men to Saxony and Silesia in three weeks. In 1870 nine lines carried more than twice as many to the Rhine in eighteen days, and the French, with better lines and no timetable, never caught up.',
  },
  gaugeDay: {
    title: 'The South\'s gauge',
    game: 'Roads in Virginia and North Carolina run on the standard gauge, and nearly all the rest of the South on five feet. Freight that crosses from one to the other is unloaded and loaded again, which costs money and sends shippers another way. In the summer of 1885 the roads agree to change together. A change of gauge ordered between then and the last day of May 1886 costs less than a third of what it does alone, takes up to six months to prepare, so it should be let by December, and then waits for the day. On that day every road that has paid goes over at once. A road that has not is cut off, and no neighbor takes its cars until it changes.',
    history: 'On May 31 and June 1, 1886 the Southern roads moved one rail three inches on more than 13,000 miles of line. The spikes had been half drawn and the new ones set beforehand. It cost under a hundred dollars a mile, besides what had been spent on engines and cars.',
  },
  cotton: {
    title: 'The cotton season',
    game: 'Cotton is most of what the Southern roads carry. The bales reach the depots in September, the cars are full from October to February, and the summer is slack, so a road needs money put by to reach the fall. The papers tell the size of each crop in September. Farmers plant more after a winter of high prices and less after a poor one. When the crop brings good money the cotton towns buy more and grow faster, and when it does not they stop.',
    history: 'Middling cotton brought 43 cents a pound in New York in 1866, 12 cents in 1880 and 7 in 1894. The South grew more every year and was paid less for it.',
  },
  newSouth: {
    title: 'New South industry',
    game: 'As the years go by new trades come to Southern towns, and each is marked on the map when it does. From then works of that kind may be founded there, by you or by others. They are phosphate at Charleston and later Ocala, coal at Knoxville, iron at Birmingham, where the coal is at hand too, tobacco at Durham and Winston, cotton mills in the Piedmont, pine at Waycross and Brookhaven, and resort hotels in the mountains and in Florida. Lots in a town bought before its trade arrives are the cheapest.',
    history: 'Birmingham was a cornfield in 1870 and had 26,000 people in 1890. Flagler\'s Ponce de Leon opened at St. Augustine in January 1888 and Plant\'s Tampa Bay Hotel in 1891.',
  },
  lobbyist: {
    title: 'Your lobbyist',
    game: 'A man in the capitals who makes friends for your roads. Spend on him each month and point him at a legislature, and his friends vote your way on charters, rates and laws.',
    history: 'Lobbyists like Sam Ward entertained legislators lavishly in Washington, and railroads kept men on retainer in every state capital.',
  },
  debates: {
    title: 'Before the legislatures',
    game: 'Charters and bills now before Congress and the state houses. Click a bill to work it. Testify, buy space in the papers, give dinners (your lobbyist makes them go further), or keep a member on retainer, who leans every bill in that house your way for a year. Each agent adds a move. Your newspaper man takes the bill up in his paper, your attorney drafts amendments (a bad law passed with them lapses in two years), your detective finds something on the chairman, and your guards pack the gallery. The rougher moves can come out, and then the votes swing the other way. A state house where your roads run takes up a railroad bill now and then. Aid acts, right-of-way acts and general railroad laws help you, while taxes on earnings, stock-killing laws and anti-pass laws do not. From a state\'s own page you can have a friendly member bring in a bill of yours, or a repeal of a law you dislike, if you keep a lobbyist or have friends there. In the Trunk Line Wars, click a man\'s portrait on that page to pay him or to give him your word. Each man remembers what you did for him and to him, votes with whoever pays him, and keeps his memory if he rises to Speaker or governor. A promise is due within the year, and a broken one is worse than none.',
  },
  politicians: {
    title: 'The politicians',
    game: 'Everyone who counts in every house, the governors, Speakers, chairmen, members and bosses, and anyone who owes you a favor. Type part of a name, or narrow the list by state, title, how he stands with you, party, bloc and nature. Click a man to see what is known of him and to act on him, just as on his state\'s page.',
  },
  backlash: {
    title: 'Backlash',
    game: 'Money spent on a house makes the next favor there more costly, and your lobbyist does less with his. It eases within the year once you stop. The state notices too. Your spending, a bad name, payments that come out, high rates and wrecks all build its anger, which is on the state\'s page. Anger cools the house, takes the nerve of men you would pay and hurts your friends at elections. Once a state is restless it may start a reform drive, which brings in bad bills and turns out men in your pay, or name a committee, which digs for secret payments for four months, or its papers may print what you spent. A rival with track there may pay to stir it up. It passes if you leave the place alone. Good works, a friendly paper, a kind story or a gift to charity cool it faster.',
    history: 'In 1873 a committee of the New York Assembly found that the Erie had spent more than $1,000,000 in 1868 alone on what its books called extra and legal services.',
  },
  stateTreasury: {
    title: 'The state treasury',
    game: 'Each state taxes property, and the railroads where there is a tax on them. It pays for schools, asylums and courts, the interest on its debt, and any aid act. The books close each December. After a short year the levy goes up, the house grows cooler toward the railroads, and the treasurer may ask for a tax on their earnings, unless you have lent the state enough to cover it. Two short years end an aid act. A state deep in debt that keeps running short may stop paying its bondholders. It then pays no aid to new track until it settles, and any note of yours goes for about a third. The state may ask for a loan under Lending. The voting blocs follow the times too. Farmers mind low grain and high freights, labor its pay, merchants the freight left behind. Angry blocs lean against the railroads and win more seats.',
    history: 'Virginia paid almost nothing on her debt from 1861, and in 1871 funded two thirds of it and left the rest to West Virginia. In 1841 and 1842 eight states and the territory of Florida stopped paying, Indiana, Illinois, Michigan and Pennsylvania among them.',
  },
  monopolies: {
    title: 'Monopolies and trusts',
    game: 'The game counts how much of a state\'s railroad freight one man\'s roads carry, or one pool. One road alone has combined with nobody. Past half the talk begins, and at 60% people call it a monopoly, sooner where the rates are high and later where they are low. Farmers and merchants lean against the railroads, and the state grows angrier with you if the hold is yours. When the outcry is loud enough a member brings in a law. From 1867 it forbids joining roads that compete, and from 1889 it reaches pools and trusts as well. Under such a law the attorney general, or on the maps of the wider world the public prosecutor, may sue. If he wins, a man gives up the chair of his second road there for five years, and keeps his shares. You can hire counsel, settle by giving up your smallest road there, or have a judge who is a friend. When the suit is against a rival you can send the attorney general evidence, and you can have a law brought in against a rival\'s hold from the state\'s page. The federal act of July 1890 is slow. Its courts leave the trades alone after 1895, take up pools from 1897 and holding companies from about 1902. You can ask competing roads into a pool, once a year for each road. With 30% of a trade in at least three works you can form a trust, which raises the price for everyone in the trade by up to a fifth. Members drift away from it, sooner in a bad market. A holding company, which Pennsylvania charters after the war and New Jersey from 1888, makes a state suit much harder to win, and a federal one easier once the courts learn to look for it.',
    history: 'Kansas, Maine, Michigan, Missouri, Nebraska, North Carolina, Tennessee and Texas passed antitrust laws in 1889, a year before the Sherman Act. New Jersey let one company hold another\'s shares from 1888. Ohio\'s court ordered Standard Oil out of its trust in 1892, and it took years to obey. The Supreme Court would not touch the sugar trust in 1895, and broke up the Northern Securities Company in 1904 and Standard Oil in 1911.',
  },
  stateAid: {
    title: 'Endorsed bonds',
    game: 'In Reconstruction the Southern states put their names on railroad bonds, so much for every mile of new line in the state. Ask a house for it from the state\'s tile here or its own page. The bonds sell near par as each ten miles is certified, and the road owes the interest. If the road fails, the state takes it and has it sold. The endorsement lasts as long as the Republicans hold the house. When the Democrats take it they endorse no more, and a debt commission goes through what is out. It honors the bonds of a road that built what it said, scales down doubtful ones to half, and repudiates the rest, which leaves the road owing them alone with no banker to turn to. Miles certified early and a president\'s cut both count against you. You can work the commission like any bill, and before the state changes hands you may put money behind either side.',
    history: 'Alabama endorsed at $16,000 a mile and settled at a fraction. Georgia repudiated its endorsements in 1872 and wrote the repudiation into its constitution in 1877. North Carolina\'s special tax bonds were repudiated in 1879.',
  },
  bosses: {
    title: 'The bosses',
    game: 'The city machines deliver a legislature\'s votes, its wards on election day and its judges, for a price by the month. A boss on your retainer warms his house toward the railroads, pushes its bills your way, and helps the men you back in its close races. Each has his nature. A grasping man costs more, a genial one warms the house faster, a feared one pushes harder, a careful one is less likely to be caught, a reckless one more, and a fickle one may sell you to a richer rival, who then has the machine against you for a year. When one sells you out you may up the ante once, a lump sum of six, twelve or twenty-four months of his price. The more you bid the likelier he comes back, a fickle or loyal man more readily, a feared one less, and if he turns you down he keeps a quarter of it. When a boss is indicted, your name may be in his books.',
    history: 'Tweed\'s Ring took perhaps $45 million from New York City before the Times printed its accounts in 1871. The Erie paid it handsomely for laws in Albany.',
  },
  legislatures: {
    title: 'The legislatures',
    game: 'A map of the states, colored by the overlay you pick, such as mood, the public, laws, influence, where your lobbyist works, or warrants. Left-click a state (or the Congress tile out at sea) for its special projects and their prices, its bosses, and whether your lobbyist works there. Right-click it for its page, with its people, its party in control, its officials, the roads that run there. A scroll under a name means bills before the house. Hover it for the odds each passes. A hat is a boss, green on your retainer, gold to be had, red working for a rival. Rival barons buy bosses too. Friendly legislatures grant charters and kill hostile bills, and hostile ones pass rate laws and open investigations. The people are counted from the censuses of 1860, 1870 and 1880.',
    history: 'The Granger movement of farmers won railroad rate laws in Illinois, Iowa, Minnesota and Wisconsin between 1871 and 1874.',
  },
  congress: {
    title: 'Congress',
    game: 'The national legislature, which can pass laws that bind every road on the map.',
    history: 'Congress gave land grants to the Pacific railroads in the 1860s and investigated the Crédit Mobilier in 1873.',
  },
  law: {
    title: 'The law',
    game: 'Lawsuits against you and your roads, and the court judgments that follow. Pay to settle, or fight and risk a larger judgment. High notoriety brings more suits. When a scheme is revealed, shareholders sue only if the sum is worth a lawyer\'s fee, at least $10,000 (£2,000 in Britain) or half a percent of the road\'s paid-in capital, whichever is larger. At that bar it is an even chance, and at four times it, near certain. A committee sits only over a larger sum, at least $50,000 (£10,000) or two percent of the roads\' capital, and always when members of a legislature held the shares. Smaller scandals make a paragraph in the papers and cost you less notoriety. A notorious man is sued and summoned for less. Above 40 notoriety the bars drop, to 40% of their height at the worst. A prosecutor may swear out a warrant in any state where your friends cannot protect you, sooner where a rival owns the judges, and more readily the bigger the sum.',
    history: 'Courts were weapons in the railroad wars. In 1868 judges in New York issued rival injunctions for Vanderbilt and for the Erie ring.',
  },
  fortune: {
    title: 'Your fortune',
    game: 'Your own cash, shares and debts, kept apart from any railroad\'s treasury. It is the measure of your career at the end of the game.',
  },
  sandbox: {
    title: 'Sandbox',
    game: 'Pick a map and set your own rules on it. Open the calendar in any year from 1830 to 1940. Choose up to 20 rival barons, the map\'s own men first, then newcomers of no history. Open with up to 50 railroads, either the map\'s real roads drawn at random or roads of chance between its towns. Under Baron starts, set how many barons are at work from the first and how many years they play before a man of your own making arrives. The rest come one by one on dates of chance, at least the interval you set apart, each founding a road or buying control of an independent one. Or let the game draw all that. History can be Historic, with the panics, wars, tariffs and laws of the country happening on their dates from whatever year you open in, or Random, with downturns, wars and elections coming by chance. Your money is what the man you play would have. The year you open in sets the size of every town, the prices of labor, iron and coal, the tariffs, and what track costs to build. With Random history, prices wander instead of following the record.',
  },
  cityGrowth: {
    title: 'How the cities grow',
    game: 'Every city grows by its own births, by the immigrants who land at the seaports or come on from them, and by settlers moving west. In a scenario the cities keep to their census figures on average, with the immigrants and the westward tide heavy or thin in the years they were, heavy before 1873 and after 1879, thin in the hard times between. In a sandbox you can choose random growth instead, where each city has fortunes of its own. Every January the Gazette reports the year\'s immigrants and the fastest-growing cities.',
    points: [
      'Railroads draw people by what they do for a place, its reach to markets, meaning how cheaply a ton goes from it to every other place on the map, by rail, by boat in the open season, or by wagon. A line that brings the cities nearer helps, and so does a second road, which holds the first one\'s charges down. A road that overcharges its towns starves them.',
      'A town the railroad reaches for the first time booms. A place no railroad serves draws only half the newcomers it would.',
      'Where the game keeps wages by region, a region that pays over the rest of the country draws more newcomers, and one that pays under it draws fewer.',
      'Works bring their hands, and each hand brings a family and the storekeepers who live off the payroll. They come over a year or so, and drift away when the works close.',
      'A strike of coal, oil, ore, salt or timber brings a rush of fortune seekers for a year and a half.',
      'The traffic a city sends grows with its people and their trade. A city that has grown makes more merchandise for each of its people, and a works town more still.',
    ],
    history: 'New York, with Brooklyn and Jersey City, grew from 1.1 to 1.9 million between 1860 and 1880, three quarters of all immigrants landing at Castle Garden. Chicago grew from 112,000 to half a million, with the Great Fire between. Immigration ran at 300,000 to 460,000 a year until the panic of 1873, fell to 140,000 by 1877, and broke all records from 1880. Pithole, Pennsylvania, went from a farm to 15,000 people within months of the oil strike of 1865, and was empty again by 1868.',
  },
  townWorks: {
    title: 'Works in a town',
    game: 'Your own works and other men\'s. Capitalists from the big cities found collieries, furnaces, sawmills, wells and the heavy mills where a railroad meets something worth working, and soonest where a strike has just been made. Their freight runs on the roads like any other and pays the roads their charges. They crowd your works\' markets, at half the weight of works of your own, and their hands fill the town. Others build up to a large works, enlarge those that pay, and shut those that lose. When one is open you may buy it from its owners, who ask its plant and a few years of its earnings, and a fifth over. Every town of size also has works of its own trade, its mills, wharves and packing houses, run by local owners. You can buy those too. Their hands already live in the town, so buying them brings no new people, though enlarging them does. On the town plan each works is marked by its kind and colored by whose it is.',
    history: 'Carnegie\'s Edgar Thomson works rose at Braddock in 1875 where the Pennsylvania and the Baltimore and Ohio met the Monongahela. The coal and iron companies of the anthracite field were mostly the creatures of its railroads, or became so.',
  },
  prospecting: {
    title: 'Prospecting',
    game: 'Some towns stand over a seam of coal, a bed of ore, an oil pool or brine springs, or in good timber, and nobody knows it yet. Prospectors find them in time, three times sooner where a railroad serves the town. A strike marks the town on the map for what it is now, lets works of its kind be founded there, brings a rush of fortune seekers, and lifts the town lots. You may send a party of your own to look over a town. If it finds something, the strike is your secret for up to nine months, or until your own works there open, which gives you time to found works or buy the lots before the country knows.',
    history: 'Edwin Drake struck oil at Titusville in 1859, and within a year the creek was lined with derricks. Rockefeller\'s men and the railroads\' agents watched every new field.',
  },
  townLots: {
    title: 'Town lots',
    game: 'Buy a town\'s land before the railroad comes and sell it when it has. A town\'s lots are worth more as it grows, half again its growth. They are worth two fifths more once a railroad serves it, a little more on the rumor while a line is building toward it, and nearly a third more for four years after a strike. They fall in hard times with everything else. They pay a ground rent of about two percent a year after the taxes. The land agent takes four percent on each purchase and each sale, and you can hold no more than a quarter of a town. The papers notice when your own road opens to a town whose lots you have bought up. On the town plan the open lots are the dashed blocks at the edge of town. Click one to buy that block, and click a block of yours to put up houses to let. Houses cost about three quarters of the ground and pay about eight percent a year on their cost while the town fills them, less in a town people are leaving or in hard times. They sell with the lots. Click a lot of yours to sell just that one, or sell a town\'s lots from its Land sheet. Every lot you hold is listed under City Lots in your Portfolio, where you can sell one, a town\'s worth, or all of them at once.',
    history: 'The Illinois Central sold two and a half million acres and laid out dozens of towns along its line. The Union Pacific\'s directors, and the Central Pacific\'s Big Four through their Contract and Finance Company, kept town-site companies of their own, which bought the land where the stations were to go before the road announced them.',
  },
  backgrounds: {
    title: 'Where your money came from',
    game: 'A baron of your own making starts as an heir, an agent for other men\'s capital, a clerk who saved, a war contractor or a speculator. Each start has its own money, an advantage and a catch. Capital that belongs to backers counts against your fortune, takes its return every quarter, and is called home if you miss two payments or, for the London house, if your name gets too black. You can pay your backers off in full at any time and be your own man.',
    history: 'Much of the money in American railroads was other people\'s. English and Dutch houses bought the bonds, Boston syndicates such as the Forbes group backed the Western roads, and more than one great operator began as a clerk, a drover or an army contractor.',
  },
  exchange: {
    title: 'The Exchange',
    game: 'What your own money can buy besides railroad shares, such as government and corporate bonds, the stocks of the telegraph, express, steamship, coal and mining companies, and the commodity pits, from gold and copper to wheat, corn, coffee and oil. Each group rolls up with a click on its name. Some issues come to market only in later years, and a bond in default pays nothing until its holders recover what they can. Each is dealt in by the lot. Bonds and the better stocks pay you every June and December. Each has a value it is really worth, which follows the times, and a price that wanders round it. A large order moves the price against you, the more so in a thin market. What you hold counts in your fortune at the quoted price.',
    history: 'On Black Friday, 24 September 1869, Jay Gould and Jim Fisk ran gold to 162 before the Treasury sold and broke them. Governments were the safe paper of the day, and Pacific Mail and Western Union were the speculative favorites of the Street outside the railroad list.',
  },
  manager: {
    title: 'Your business manager',
    game: 'A man who reads your books so that you need not. Hire him in the Agents drawer. At the end of each month he goes through the Statistician\'s Office and leaves on your Desk the few matters that want your attention, each with the page it came from and the place to act on it. He decides nothing himself, and the Office is yours to open with or without him.',
    points: [
      'A worry is something losing money, such as a road, a works, the freight on certain lanes, or a works whose buyers have gone elsewhere',
      'A chance is something that could earn more, such as other rates on a road, idle money that could call in costly bonds, or a works that should run longer or shorter hours. Only the two dearer men look for these',
      'The dearest man also watches other people\'s roads for cheap shares and the towns for sites where a new works would pay. All he has to go by is what those roads print, and some of them print lies',
      'For other rates he runs the road\'s traffic again at each of them, with everyone else\'s rates as they are. The other roads may not leave theirs so',
      'He leaves alone what would not pay for a third of his own wages, so a dear man says nothing of small losses',
      'A matter stays on your Desk for half a year at most, or until it is no longer true. He does not raise the same one again within the year unless it has grown by half',
    ],
    history: 'In 1891 John D. Rockefeller, worn out by people asking him for money, hired a Baptist minister named Frederick T. Gates to deal with them. Gates was soon looking into his investments as well, and found that many had been made on the word of friends. On Puget Sound a railroad had been built up to a mine before anyone had properly tested the ore.',
  },
  broker: {
    title: 'Your broker',
    game: 'A house that manages money for you on the Exchange. Give it a sum to start and, if you like, so much a month from your cash, and set the slider for how bold it is to be, from government bonds alone, through a balanced account, to stocks and the commodity pits. It buys and sells for you, keeps a little cash, pays the coupons and dividends into the account and takes a yearly fee and a commission on each deal. Each house has a strength, such as an eye for value or an ear for trouble, and a failing, such as timidity, high charges or loose bookkeeping. Some houses fail in the panics, and then the receiver pays you what he can, six months later. The Banks page in Markets shows how each house stands. You can pay in, take out or close the account at any time.',
    history: 'Fisk and Hatch, Henry Clews and Jay Cooke sold the war loans to the public, and after the war they took accounts from anyone with savings. Lockwood and Company went down on Black Friday in 1869, and Henry Clews and Fisk and Hatch in the panic of 1873. Fisk and Hatch paid every customer in full.',
  },
  banks: {
    title: 'The banking houses',
    game: 'The houses that hold the country\'s ready money. Each takes deposits and puts them out in loans to brokers, loans to rich men on their railroad shares, railroad bonds, and now and then one great venture that cannot be sold in a week. When a road stops paying or a rival is ruined, the houses that lent to him lose by it. A house shuts on the day its depositors want more than it can lay hands on.',
    points: [
      'The bar shows how large a run a house could meet. The less the partners have of their own behind the deposits, the faster people come for them',
      'When a house shuts, its loans are called, shares and bonds fall, the houses with balances there are short, and the next weakest is tested. It stops when a week goes by with nobody shut',
      'If the house that lent to you on margin shuts, the next lender wants the full margin at the month\'s end. If your broker\'s house shuts, its assignees have your account until they pay out. Bonds it sold fall in price. Your own cash is safe',
      'After a run, call money costs more for a year or two and fewer houses are left to sell a road\'s bonds',
      'The great failures of history are likely and not certain. A house goes on its day if it has sunk enough in its great venture, and how many go with it depends on their books',
      'Some banks have shareholders who answer for all it owes. When one shuts, its depositors are paid in full and its shareholders are ruined',
      'Where history is not on its own dates, as in a sandbox moved to other years, a bold house finds ventures of its own',
    ],
    history: 'Jay Cooke and Company closed on September 18, 1873, over the Northern Pacific. Fisk and Hatch closed the next day over the Chesapeake and Ohio, the Union Trust Company the day after, and the Stock Exchange shut for ten days. Fisk and Hatch and the Union Trust both opened again in December. When the City of Glasgow Bank shut in October 1878, its shareholders were called on for £2,750 for every £100 of stock, and about four in five of them were ruined.',
  },
  orders: {
    title: 'Orders on the book',
    game: 'Orders you leave to be filled when the price comes to them. A limit order buys at your price or less, or sells at your price or more. A stop order waits for the price to cross your stop and then deals at the market, so to sell, it is a stop-loss. A stop-limit waits for the stop and then deals only at its limit or better. A trailing stop follows the price as it moves your way and deals when it turns back by the margin you set. While you are short of something on the Exchange, the order to leave is a cover. It buys your short back, as a limit to take the profit when the price falls or as a stop to cut the loss when it rises. Orders are good until you cancel them or for the month only. The broker looks at his book each week and at the month\'s close. An order he cannot fill, for want of cash or of shares, he cancels and tells you.',
    history: 'Brokers of the day took orders "at a limit" and "stop orders" much as now, by note or by messenger, and the stock ticker of 1867 let them watch the price from the office.',
  },
  labor: {
    title: 'Labor relations',
    game: 'The men by trade, as the railroads reported them, from engineers and firemen, conductors and brakemen, station men and telegraphers, the shops, the track gangs and the clerks, with what each trade earns a day and was paid last month. The payroll is the wage share of the running costs and of track upkeep, so it moves with traffic and with pay. The superintendent sets the general wage scale and conditions, and you set the rest. Differentials pay one group more or less than the scale. A group paid below the rest grows bitter and may walk out, and the others come out with it. A long working day needs fewer crews but tired men wreck more trains, and a ten-hour day costs more and the men like it. Fines and dismissal on the spot drive the good men off, but Brown\'s record system keeps them. Benefits cost a share of the payroll each month. Surgeons and a relief association cut the men\'s damage claims, reading rooms cut wrecks, and pensions keep men on. The brotherhoods grow as the years pass. Blacklisting their members keeps strikes rarer but makes each one long. Recognizing them makes strikes rarer still, unless you cut the pay of enginemen or trainmen below the schedule you signed, when they come out almost at once. Men who are content stay, but when the road is hated a third of them leave each year, and green hands cost money and lives.',
    history: 'The Brotherhood of Locomotive Engineers was founded in 1863, the conductors\' order in 1868, the firemen in 1873 and the trainmen in 1883. The Baltimore and Ohio started its relief association in 1880 and its pensions in 1884, and the Pennsylvania followed. The great strikes of 1877, the Burlington strike of 1888 and the Pullman strike of 1894 were fought over wage cuts, the classification of engineers, and the right to belong to a union at all.',
  },
  conditions: {
    title: 'Conditions',
    game: 'Each box is one market. Click it for a window with its figures and a chart you can turn. Agriculture shows the year\'s harvest, exports and imports for each crop, and lets you chart prices, dealings and trade together. The state of trade, the money market and the harvest. Good times raise traffic and share prices, but they also stretch the money market. Call money grows more costly, gold goes out, a bank or two shuts, and if the boom runs on it ends in a panic. The Money Market news prints each warning once, so a careful reader can be in cash before the break. The crop reports of June and August say roughly what the harvest will be, and September tells the truth, and the grain trade runs heavy or light on it for a year. In a slump the barons open rate wars sooner, and a road that cannot earn its interest is sold under foreclosure, which waters its stock and lightens its debt.',
    history: 'The Panic of 1873, set off by the failure of Jay Cooke & Company, began a depression that lasted until 1879.',
  },
  goods: {
    title: 'Goods by region',
    game: 'What a ton of grain, coal or pig iron fetches at each trade center, and what is in store there. Each town trades at the center nearest to it. Farms, mines and furnaces fill the stores, people and works draw them down, and merchants carry a good wherever it fetches more than it costs at home and the freight there. Prices rise where the stores run low. Where the lakes, canals or rivers freeze, grain piles up on the farm side of the ice and grows costly on the other, and longer in a hard winter than in a mild one. Where grain, coal or iron is landed from abroad, its price there holds down the price at home, and what is sold abroad raises it. Each region has its own harvest. Coal miners go out now and then, and a flood holds up the grain and coal on the track beside the river. A mark by the market tells of them. Your own mines bargain with their own men. The freight counted is what the railroads charge now, so cheap rates bring two markets closer together. Hold the pointer on a price for how it stands against the usual for the month, and why. Click a market for its month line by line. A furnace burns two tons of coal for each ton of iron, so when coal is costly less iron is made and its price climbs, and the price of rails climbs after it. Costly rails make new track, a relay in steel and the yearly renewals cost more, and cheap ones make them cost less. Grain, coal and iron on the railroads follow these markets. A big crop, a cheap market at one end, a costly one at the other or a cut in rates sends more over the line. What the roads have no room for waits in store, so it grows cheaper where it is and more costly where it was going. Grain, coal and pig iron on the Exchange follow the price at one of these markets. Your own farms, collieries and furnaces sell at the price where their goods go, and mills buy at the price where their stuff comes from. The dealers keep part of the gap between a costly market and a cheap one, so a works sees less of it than this page shows. What your works make and use is counted in the stores here, so a great colliery can bring down the price of its own coal. A road\'s contracts for coal and rails go by the country\'s price.',
    history: 'Chicago\'s Board of Trade dates from 1848.',
  },
  regionWages: {
    title: 'Wages by region',
    game: 'What a laborer earns a day in each part of the country, by the same trade centers as the goods. Pay climbs where works want hands, where gangs are building railroads and works, and where coal and iron sell well. Good times lift it everywhere and hard times bring it down. It climbs over most of a year and falls more slowly. The railroads pay their men by the going wage along their lines, on top of the scale the superintendent sets, so a line through busy country costs more to work and to keep up. The works in a region pay it too, and a town full of works pays a little over its region. New track and new works cost more to build where wages are high. Good pay draws newcomers from the rest of the country, and as they come they want work themselves, so the wage settles back. People in good pay also buy more grain and coal. No region strays far from the country\'s usual wage. Click a region for what moves its wage and where it is heading.',
    history: 'From 1869 the pay of many anthracite miners rose and fell with the price of coal, on a scale agreed with their union. In the hard times after 1873 wages were cut all over the country, and the railroads\' cuts of 1877 set off the great strikes of that summer.',
  },
  carsWanted: {
    title: 'Grain, coal and iron',
    game: 'What shippers offered this road last month and what it carried. How much they have to send depends on the crop, the mines and the prices at each end, which are under Goods in Markets. Grain, coal and iron take the room other freight and the passengers leave. Iron counts the ore going to the furnaces and the pig, bar and rails coming away. A division takes no more once it is a quarter over what its track should carry. A strike, a flood or a lost bridge turns much of it away as well. Shippers then try the next road, and the boats if the water is open. The rest waits, and part of it is offered again the next month. A second track, a new bridge or better engines win it back. On your own roads the general superintendent says why it was turned away. An able man names every cause, the tons, where the freight went and what would win it back. A middling one gives the main cause in round figures. A poor one gives one reason, and sometimes the wrong one.',
  },
  barons: {
    title: 'The barons',
    game: 'The other capitalists in the game, ranked by what the Street believes each is worth, with the roads and miles he controls and what he is about just now. Their wealth is the measure you are judged against. Click a name for the man himself. A rival\'s worth counts his ready money and his shares at today\'s prices, less what he owes. The rivals keep houses, borrow on margin and are sold out on the same terms as you, and the houses that lent to a ruined man lose by him. A man whom history ruined goes only if his books are bad when the day comes, or the bank he stood with has shut. They choose each move for what they are after, and the Gazette gives the reason. Shares a rival buys quietly stay his secret until they come out, unless a man of yours is watching his brokers. They remember who took a road from them, bought into one, cut rates against them, broke a pool or set a judge on them, and the memory fades over a few years. A man with a score to settle opens a rate war, goes after the other man\'s road or takes him to court. One who has been sold out draws in for a year. A man whose way is shut for two years settles for the next best thing. When one man\'s roads take far more than anybody else\'s, two or more of the others may agree to act together against him, and that goes for you too. Selling a man a road he wants or joining his pool softens him. Your own figure is exact.',
  },
  ship: {
    title: 'Shipping a carload',
    game: 'Send a car from one city to another to see the route, the railroads it uses and what it costs. It shows where interchanges and gauge breaks slow the traffic.',
  },
  family: {
    title: 'Family',
    game: 'Your household. A good marriage raises your standing in society, which makes bankers lend cheaper, legislators listen and shareholders trust you. A good family may refuse you. It weighs your standing, your fortune and what the papers say of you, and the heiress\'s family is the hardest to please. A refusal costs a little standing and closes those doors for six months. A marriage for love is never refused. If you have not the cash for the household, your banker advances a year\'s expenses on your note. If he will not lend, you choose what to sell. Possessions cost standing, and shares sold under pressure are marked down by the Street. Bills left a month bring the tradesmen to law, and the sheriff chooses for you. In a game with old age, you grow older each year and the odds of dying climb after 45, about one in fifty a year at 60 and doubling every eight years. Your doctor warns you when they grow long. When you die, the eldest son inherits, or the child you name, or a daughter\'s husband, who takes the family name. With no children, adopt an heir from 40 on. The heir keeps one of your traits and brings one of his own, and every share, road and house. Death duties where the law has them, the other children\'s portions and the widow\'s come out of ready money, and your bad name fades to less than half. Warrants and offices die with you. With no heir at all, the game ends.',
  },
  home: {
    title: 'Home',
    game: 'The city you live in. The legislature of your home state is a little kinder to a magnate who lives there.',
    history: 'Railroad fortunes built the mansions of Fifth Avenue and later the summer cottages of Newport.',
  },
  lending: {
    title: 'Lending',
    game: 'Rival railroads short of money, governments and other companies come to the Street now and then asking for a loan of so much, for so many years, at a rate. Each request stays open three months, and the Gazette reports it. Take up all of it or part. Interest comes to you each month and the principal at the end. Money lent to a road goes into its treasury, so you may be paying for a rival\'s building. If the road goes to a receiver it stops paying, and when it is reorganized it settles for sixty cents on the dollar. A state may repudiate in hard times and a company may fail, and then you get about a third. Lending to a state warms its legislature to you a little. Hard times bring more requests, at better rates.',
  },
  bond_blocks: {
    title: "Banker's offerings",
    game: "Now and then a banking house that sold a road's bonds offers a block of them at a discount to the Street price, when it holds more than its customers will take, when money is tight, when the road's earnings look thin, or when the house itself fails and its assignees must sell. The offers are listed under Corporate bonds, marked Banker's offering, or Assignees' sale when the house has failed, apart from the bonds that trade on the Exchange. Take a parcel or the whole block while the offer lasts, three to six months. The house sells at its own counter, so there is no broker's commission. You hear of a block first, and after a month the rival barons may take some or all of it. Whatever is left when the offer ends goes to the brokers, and from then on the road's bonds have a line of their own on the Exchange, among the corporate bonds, where anyone may buy and sell them at the Street's price and commission. Your bonds pay their share of the road's interest each month, are paid off at par as its sinking funds draw them, and stop paying if the road goes to a receiver. Hold a quarter of a road's bonds and you chair its bondholders' committee. You can sell them on the Street at any time. The Street price follows the road's earnings behind the coupon, but it does not sit still. The money market's temper for railroad paper rises and falls with the stock market, London houses, savings banks and estates buy and sell in size, and the plungers deal in bonds too, buying them cheap, running with a move, selling short a road they think will pass its coupon, or working a pool or a raid. Your own buying lifts the price a little after the deal, and your selling lowers it. All of it fades, and the price comes back toward what the earnings say.",
    history: "A banking house usually bought a railroad's bonds outright and then sold them from its own office at a price it advertised, through its agents and in the newspapers, rather than on the Stock Exchange, where bonds already in the public's hands were bought and sold secondhand. Jay Cooke & Co. closed its doors in September 1873 with millions of Northern Pacific bonds unsold on its shelves, and its assignees sold them for what they would fetch.",
  },
  standing: {
    title: 'Standing in society',
    game: 'How society regards you, from 0 to 100. It drifts toward the mark on the bar. Every perk in the table grows with it. Bankers lend cheaper, legislators listen and shareholders trust you. Houses, amusements, a family and good works raise it, and a bad name pulls it down.',
  },
  spending: {
    title: 'Spending your own money',
    game: 'Houses, amusements and good works from your own fortune. Each comes in several choices with their own price, upkeep and standing. Trade a possession up or down and the old one is sold toward it. Old Masters are bought one at a time from what the dealers have each quarter, and every picture adds its standing. Churches and colleges can each be given once at every size, and count for ever. Charity and a season away are once a year, and a tour of Europe gets the dealers\' best prices for a year.',
    history: 'Vanderbilt gave a million dollars to found Vanderbilt University in 1873, partly to mend his reputation.',
  },
  construction_rivals: {
    title: 'Rival construction',
    game: 'Lines your rivals are building. A rival line that will parallel yours or reach a city first is a threat worth watching.',
  },
} satisfies Record<string, HelpEntry>;

export type HelpTopic = keyof typeof HELP;

/** The notes that were written for one country outside America, whose history is that country's and is told there. */
export const NOTES_OF: Readonly<Record<Exclude<Nation, 'us'>, readonly HelpTopic[]>> = {
  gb: ['calls', 'committee', 'idleActs', 'treaties', 'runningPowers', 'contractLines', 'lloyds', 'termini', 'underground', 'tubes', 'railwaymen', 'tunnel', 'commission', 'blockBrake', 'greatWorks', 'coalDocks', 'raceNorth', 'barings', 'financeCompanies'],
  de: ['crown', 'founders', 'purchase', 'syndicates', 'lightRailways', 'abroad', 'houseBanks', 'staff'],
  jp: ['electricRoads', 'branchLines', 'wantedLines', 'earthquake', 'buses', 'bankPanic', 'familyHouse', 'warControls', 'warOrders', 'airRaids'],
};

/** A note as it is read in a country, with what is said of it there put over it. The history of another country is left out. */
export function noteIn(topic: HelpTopic, nation: Nation, said: Partial<Record<HelpTopic, Partial<HelpEntry>>>): HelpEntry {
  const note: HelpEntry = HELP[topic];
  return nation === 'us' || NOTES_OF[nation].includes(topic) ? { ...note, ...said[topic] } : { ...note, history: undefined, ...said[topic] };
}
