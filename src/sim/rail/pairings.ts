import type { Fx } from './baronFx';
import type { BackgroundId } from './backgrounds';
import type { PlayerProfile } from './player';
import type { TraitId } from './traits';

// Where a background and a trait meet. The same temperament plays out
// differently according to how a man made his money: a Builder who answers
// to a syndicate is given time to finish, while a Builder who sold the army
// its blankets finds the state capitals open to him and the papers watching.
// Each pairing is one more row of effects on top of the two it joins.

export interface Pairing {
  background: BackgroundId;
  trait: TraitId;
  label: string;
  /** What it means, in a sentence, for the tooltip. */
  line: string;
  fx: Fx;
}

const P = (background: BackgroundId, trait: TraitId, label: string, line: string, fx: Fx): Pairing => ({ background, trait, label, line, fx });

export const PAIRINGS: Record<string, Pairing> = {
  // Old Money Heir.
  'heir|showman': P('heir', 'showman', 'Society Darling', 'Society forgives one of its own a little display.', { showCost: 0.5, loyalty: 0.02 }),
  'heir|upright': P('heir', 'upright', 'Pillar of Society', 'The family name and a clean record vouch for each other.', { standing: 5, fade: 1.25 }),
  'heir|banker': P('heir', 'banker', 'The Family Bank', 'Your father banked with the same houses you do.', { loanLimit: 1.15, bond: -0.0025 }),
  'heir|ruthless': P('heir', 'ruthless', 'Black Sheep', 'The family hears every story told about you, and believes it.', { darkCash: 0.9, darkNotoriety: 1.2 }),
  // Consortium Agent.
  'consortium|builder': P('consortium', 'builder', 'Syndicate Works', 'The backers see their money going into iron and wait for it.', { flags: ['backersWaitBuilding'] }),
  'consortium|speculator': P('consortium', 'speculator', 'Syndicate Account', 'You trade on margin with the backers behind you, and they watch every call.', { marginDown: 0.08, flags: ['marginCallMisses'] }),
  'consortium|pennyPincher': P('consortium', 'pennyPincher', "Backers' Favorite", 'A careful agent is worth a lower return.', { backersRate: -0.01 }),
  'consortium|showman': P('consortium', 'showman', 'Spending Their Money', 'The public loves the show. The backers are paying for it and want more.', { backersRate: 0.01, loyalty: 0.03 }),
  // Foreign Banker's Agent.
  'foreign|banker': P('foreign', 'banker', "The House's Man", 'European houses take your bonds on your word.', { bond: -0.0025 }),
  'foreign|upright': P('foreign', 'upright', 'A Sound Man', 'The house trusts you further than its other agents.', { recall: 10 }),
  'foreign|politician': P('foreign', 'politician', 'Native Friends', 'Your friends in the capitals forget where the money comes from.', { lobby: 1.15 }),
  // War Profiteer.
  'profiteer|builder': P('profiteer', 'builder', 'Government Contractor', 'The men who paid your army bills vote aid for your roads, and the papers remember the army bills.', { aid: 1.25, shellNotoriety: 2 }),
  'profiteer|speculator': P('profiteer', 'speculator', 'Washington Wire', 'Your friends tell you what is coming before the papers do. Bear raids in hard times are remembered against you.', { flags: ['earlyWord', 'panicShortFloor'] }),
  'profiteer|politician': P('profiteer', 'politician', 'Ring Man', 'You know which votes are for sale, and so does everyone else.', { lobby: 1.1, fade: 0.8 }),
  'profiteer|ruthless': P('profiteer', 'ruthless', 'Hard Case', 'You learned the trade in wartime.', { darkCash: 0.9, shot: 1.2 }),
  // Railroad Contractor.
  'contractor|builder': P('contractor', 'builder', 'Master Builder', 'You have built more road than any man you will hire.', { build: 0.95 }),
  'contractor|pennyPincher': P('contractor', 'pennyPincher', 'Cheap Contractor', 'You know every shortcut. So do your gangs.', { build: 0.97, strike: 1.25 }),
  'contractor|paternalist': P('contractor', 'paternalist', 'The Old Gangs', 'Your old crews follow you from road to road.', { strike: 0.8, build: 0.98 }),
  'contractor|ruthless': P('contractor', 'ruthless', 'Padded Estimates', 'You know how to pad a bill, and shareholders know you know.', { darkCash: 0.85, loyalty: -0.02 }),
  // Inventor.
  'inventor|railroader': P('inventor', 'railroader', 'Your Own Engines', 'Your patent was made for the road and you know how to use it.', { revenue: 1.02 }),
  'inventor|builder': P('inventor', 'builder', 'Patent Plant', 'Your works make the fittings at cost.', { build: 0.97 }),
  'inventor|litigious': P('inventor', 'litigious', 'Patent Fighter', 'The lawyer who defends your patent works for you on the side.', { retainerCost: 0.5 }),
  'inventor|showman': P('inventor', 'showman', 'Exhibition Man', 'Crowds come to see the inventor.', { loyalty: 0.02, charter: 0.05 }),
  // Self-Made Clerk.
  'clerk|pennyPincher': P('clerk', 'pennyPincher', 'Counted the Coal', 'You were the man who counted the coal.', { running: 0.93 / 0.95 }),
  'clerk|upright': P('clerk', 'upright', 'Honest Clerk', 'Your old employer vouches for you.', { loanLimit: 1.1, loanRate: -0.005 }),
  'clerk|railroader': P('clerk', 'railroader', 'Up From the Ticket Office', 'You have sold tickets, kept freight books and run trains.', { revenue: 1.01, running: 0.99 }),
  'clerk|secretive': P('clerk', 'secretive', 'Two Sets of Books', 'You learned to keep books in a counting room.', { darkNotoriety: 0.85 }),
  // Curb Broker.
  'broker|speculator': P('broker', 'speculator', 'Floor Trader', 'You have stood on the curb in every kind of weather.', { tradeEdge: 0.001, marginDown: 0.12 }),
  'broker|railroader': P('broker', 'railroader', 'Knows Both Sides', 'You have run trains and sold their stock.', { tradeEdge: 0.0025 }),
  'broker|banker': P('broker', 'banker', 'Respectable Broker', 'A banker vouches for you on the Street.', { loanRate: -0.005, loanLimit: 1.1 }),
  // Speculator.
  'speculator|speculator': P('speculator', 'speculator', 'Plunger', 'You bet everything and the bankers know it.', { marginDown: 0.08, loyalty: -0.03 }),
  'speculator|ruthless': P('speculator', 'ruthless', 'Bear Raider', 'Some say you break men for sport.', { darkCash: 0.9, shot: 1.2 }),
  'speculator|banker': P('speculator', 'banker', 'Reformed Plunger', 'A banker who likes you has talked the others round.', { loanRate: -0.01 }),
  'speculator|showman': P('speculator', 'showman', 'Gold Room King', 'The papers love a winner.', { loyalty: 0.03, showCost: 1.5 }),
  // Planter-Promoter.
  'planter|politician': P('planter', 'politician', 'County Boss', 'The county seat is yours.', { lobby: 1.1 }),
  'planter|banker': P('planter', 'banker', "Factor's Friend", 'Your cotton factor knows a Northern bank.', { loanLimit: 1.2 }),
  // Northern Capitalist.
  'northerner|banker': P('northerner', 'banker', 'State Street Money', 'Boston bankers take your bonds.', { bond: -0.0025 }),
  'northerner|politician': P('northerner', 'politician', 'Carpetbag Ring', 'The new statehouses deal with you, and the old families remember it.', { lobby: 1.15, fade: 0.8 }),
  // Rhineland Merchant.
  'rhinelander|banker': P('rhinelander', 'banker', 'Cologne Credit', 'The Cologne banks lend on your word.', { bond: -0.0025 }),
  'rhinelander|builder': P('rhinelander', 'builder', 'Rhine Engineer', 'You know the Belgian engineers and their prices.', { build: 0.97 }),
  // Berlin Banker.
  'berlinBanker|banker': P('berlinBanker', 'banker', 'Court Banker', 'The ministry asks your advice on loans.', { bond: -0.0025 }),
  'berlinBanker|secretive': P('berlinBanker', 'secretive', 'Discreet House', 'Your house has kept secrets for three generations.', { darkNotoriety: 0.85 }),
  // City Financier.
  'financier|banker': P('financier', 'banker', 'Lombard Street', 'Your name on the back of a bill is as good as the Bank\'s.', { bond: -0.0025 }),
  'financier|speculator': P('financier', 'speculator', 'Two Doors from the House', 'You bank on one side of the court and deal on the other.', { tradeEdge: 0.0015 }),
  'financier|secretive': P('financier', 'secretive', 'Sealed Ledgers', 'Nobody has ever seen your books, and nobody likes to ask.', { darkNotoriety: 0.85 }),
  // Provincial Promoter.
  'promoter|politician': P('promoter', 'politician', 'Member for the County', 'You sit with the men who sit on the committees.', { lobby: 1.1 }),
  'promoter|builder': P('promoter', 'builder', 'A Line of Our Own', 'The farmers along the line sell you their land at a farmer\'s price.', { build: 0.97 }),
  'promoter|paternalist': P('promoter', 'paternalist', 'Mill and Chapel', 'Half your men have worked for your family before.', { strike: 0.8 }),
  // Former Lord.
  'daimyo|paternalist': P('daimyo', 'paternalist', 'Three Hundred Retainers', 'Your enginemen\'s fathers carried spears for your father.', { strike: 0.8 }),
  'daimyo|politician': P('daimyo', 'politician', 'Hall of the Willow Chamber', 'You sat with these men in Edo Castle when it was a matter of which room.', { lobby: 1.1 }),
  'daimyo|showman': P('daimyo', 'showman', 'The Lord Is Passing', 'People still turn out at the roadside, and it still costs money.', { loyalty: 0.02, showCost: 0.8 }),
  // Nihonbashi Merchant.
  'edoMerchant|banker': P('edoMerchant', 'banker', 'House Exchange', 'Your drafts have been good in Osaka since 1691.', { bond: -0.0025 }),
  'edoMerchant|pennyPincher': P('edoMerchant', 'pennyPincher', 'The Rule Book', 'Article nine of the family code concerns candles.', { household: 0.85 }),
  'edoMerchant|secretive': P('edoMerchant', 'secretive', 'Behind the Noren', 'What is said in the back of the shop stays there.', { darkNotoriety: 0.85 }),
  // Osaka Cotton Man.
  'cottonMan|builder': P('cottonMan', 'builder', 'Smoke Capital', 'Osaka likes a chimney, and sells you the land under it for a fair price.', { build: 0.97 }),
  'cottonMan|speculator': P('cottonMan', 'speculator', 'Dojima Born', 'You learned to buy and sell what was not there yet before you could write.', { tradeEdge: 0.0015 }),
  // Junker.
  'junker|politician': P('junker', 'politician', 'Party of Order', 'You sit with the men who make the laws.', { lobby: 1.1 }),
  'junker|paternalist': P('junker', 'paternalist', 'Lord of the Manor', 'Your people take your word for things.', { strike: 0.8 }),
};

/** The pairings of the baron's background and traits. */
export function pairingsOf(p: Pick<PlayerProfile, 'background' | 'traits'>): string[] {
  if (!p.background) return [];
  return p.traits.map((t) => `${p.background}|${t}`).filter((k) => PAIRINGS[k]);
}

/** Every pairing a background has, for its card. */
export const pairingsFor = (b: BackgroundId) => Object.values(PAIRINGS).filter((x) => x.background === b);
