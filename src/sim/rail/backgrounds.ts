import { hash } from './executives';
import { sellAssets } from './legal';
import type { RailGameState, RailNews } from './railGame';
import { cur } from './money';
import { isMania, onEra, refill } from './era';

// Where your money came from. A baron of your own making is an heir, an
// agent for other men's capital, a clerk who saved, a war contractor or a
// speculator, and each start brings its own money, its own advantage and its
// own people to answer to. Other men's capital must earn its return every
// quarter and can be called home.

export type BackgroundId = 'heir' | 'consortium' | 'clerk' | 'foreign' | 'profiteer' | 'speculator';

export interface Background {
  id: BackgroundId;
  label: string;
  /** Ready money at the start. */
  cash: number;
  /** Of that, what belongs to backers and must be answered for. */
  backed?: number;
  /** What the backers take a year on their capital. */
  rate?: number;
  /** Who the backers are. */
  backers?: string;
  money: string;
  edge: string;
  catch: string;
  cast: string;
}

export const BACKGROUNDS: Record<BackgroundId, Background> = {
  heir: {
    id: 'heir', label: 'Old money heir', cash: 1_500_000,
    money: '$1,500,000 of your own, and $4,000 a month from the family trust.',
    edge: 'An old name: you start with standing in society, and bankers lend you more, a point cheaper.',
    catch: 'The family objects to scandal. A bad name stops the trust, and a worse one costs you your standing.',
    cast: 'Your widowed mother, a cousin who sits on boards, and the family lawyer.',
  },
  consortium: {
    id: 'consortium', label: 'Consortium agent', cash: 4_000_000, backed: 3_600_000, rate: 0.07, backers: 'the syndicate',
    money: '$4,000,000 in hand, of which $3,600,000 belongs to four backers.',
    edge: 'Big purchases from the first day.',
    catch: 'The backers take 7% a year, paid each quarter. Miss two payments and they call their capital and sell you up to get it.',
    cast: 'Four backers, each with his own stake, and one who thinks he could do your work better.',
  },
  clerk: {
    id: 'clerk', label: 'Self-made clerk', cash: 150_000,
    money: '$150,000: your savings, and $50,000 of it lent by your old employer, who will not call it.',
    edge: 'You know where a railroad wastes money: running costs on your roads 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth $500,000.',
    cast: 'Your old employer, a banker who likes you, and a rival clerk who does not.',
  },
  foreign: {
    id: 'foreign', label: 'Foreign banker\'s agent', cash: 2_500_000, backed: 2_200_000, rate: 0.05, backers: 'the London house',
    money: '$2,500,000 in hand, of which $2,200,000 is the London house\'s.',
    edge: 'European buyers for your bonds: your roads borrow three quarters of a point cheaper.',
    catch: 'London takes 5% a year and wants no scandal: a bad name and the house calls its money home. Congress and the press distrust foreign gold, so your lobbyist moves fewer votes.',
    cast: 'The London house and its New York partner.',
  },
  profiteer: {
    id: 'profiteer', label: 'War profiteer', cash: 800_000,
    money: '$800,000, made on army contracts.',
    edge: 'Friends in Washington and the state capitals: your lobbyist moves a quarter more votes.',
    catch: 'The shoddy blankets are remembered. You start talked about, and your name never quite comes clean.',
    cast: 'A quartermaster who knows what you sold, and a senator who knows what you paid.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 700_000,
    money: '$700,000, won on the gold room floor.',
    edge: 'You trade at the inside price: every purchase and sale of shares goes a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly: less on your note, and two points dearer.',
    cast: 'Your broker, and the men you took the money from.',
  },
};

export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[];

// The same six starts in the London of 1844, in pounds.
const BRITISH_BACKGROUNDS: Record<BackgroundId, Background> = {
  heir: {
    id: 'heir', label: 'Old money heir', cash: 400_000,
    money: '£400,000 of your own, and £1,000 a month from the settlement.',
    edge: 'An old name: you start with standing in society, and bankers lend you more, a point cheaper.',
    catch: 'The family objects to trade, and to scandal more. A bad name stops the settlement, and a worse one costs you your standing.',
    cast: 'Your widowed mother, a cousin who sits on four provisional committees, and the family solicitor.',
  },
  consortium: {
    id: 'consortium', label: 'Syndicate agent', cash: 1_000_000, backed: 900_000, rate: 0.05, backers: 'the syndicate',
    money: '£1,000,000 in hand, of which £900,000 belongs to four backers.',
    edge: 'Big purchases from the first day.',
    catch: 'The backers take 5% a year, paid each quarter. Miss two payments and they call their capital and sell you up to get it.',
    cast: 'Four backers, each with his own stake, and one who thinks he could do your work better.',
  },
  clerk: {
    id: 'clerk', label: 'Self-made clerk', cash: 40_000,
    money: '£40,000: your savings, and £12,000 of it lent by your old employer in Lothbury, who will not call it.',
    edge: 'You know where a railway wastes money: running costs on your lines 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth £125,000.',
    cast: 'Your old employer, a banker who likes you, and a rival clerk who does not.',
  },
  foreign: {
    id: 'foreign', label: 'Foreign banker\'s agent', cash: 600_000, backed: 530_000, rate: 0.04, backers: 'the Paris house',
    money: '£600,000 in hand, of which £530,000 is the Paris house\'s.',
    edge: 'Buyers on the Bourse for your debentures: your lines borrow three quarters of a point cheaper.',
    catch: 'Paris takes 4% a year and wants no scandal: a bad name and the house calls its money home. Parliament and the press distrust foreign gold, so your agent moves fewer votes.',
    cast: 'The Paris house and its London partner.',
  },
  profiteer: {
    id: 'profiteer', label: 'War contractor', cash: 200_000,
    money: '£200,000, made on commissariat contracts in the China war.',
    edge: 'Friends at the Horse Guards and in the House: your agent moves a quarter more votes.',
    catch: 'The rotten biscuit is remembered. You start talked about, and your name never quite comes clean.',
    cast: 'A commissary officer who knows what you sold, and a member who knows what you paid.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 180_000,
    money: '£180,000, won in Spanish and Mexican bonds in Capel Court.',
    edge: 'You deal at the jobber\'s price: every purchase and sale of shares goes a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly: less on your note, and two points dearer.',
    cast: 'Your broker, and the men you took the money from.',
  },
};
const AMERICAN_BACKGROUNDS = Object.fromEntries(Object.entries(BACKGROUNDS).map(([k, v]) => [k, { ...v }])) as Record<BackgroundId, Background>;
onEra((id) => {
  const uk = isMania(id);
  refill(BACKGROUNDS, uk ? BRITISH_BACKGROUNDS : AMERICAN_BACKGROUNDS);
  TRUST_INCOME = uk ? 1_000 : 4_000;
  CLERK_DEBT = uk ? 12_000 : 50_000;
  CLERK_CREDIT = uk ? 125_000 : 500_000;
});

/** Capital that is not yours, and how the men it belongs to feel about you. */
export interface Backers {
  capital: number;
  rate: number;
  /** Quarterly payments missed in a row. */
  missed: number;
}

/** Notoriety at which the family stops the trust, and the London house grows uneasy. */
export const SCANDAL = 30;
/** Notoriety at which the London house calls its money home. */
export const RECALL = 45;
/** The heir's monthly income from the family trust. */
export let TRUST_INCOME = 4_000;
/** What the clerk owes his old employer at the start. */
export let CLERK_DEBT = 50_000;
/** What a clerk must be worth before a banker will know him. */
export let CLERK_CREDIT = 500_000;
/** The lowest a war profiteer's notoriety will fade to, and where it starts. */
export const PROFITEER_FLOOR = 10;
export const PROFITEER_START = 20;
/** Payments the backers will see missed before they act. */
export const MISSED_LIMIT = 2;

export function backgroundOf(state: RailGameState): Background | null {
  const id = state.player?.background;
  return id ? BACKGROUNDS[id] : null;
}

const is = (state: RailGameState, id: BackgroundId) => state.player?.background === id;

export function backersCapital(state: RailGameState): number {
  return state.backers?.capital ?? 0;
}

/** What the backers are owed each quarter. */
export function backersDue(state: RailGameState): number {
  const b = state.backers;
  return b ? (b.capital * b.rate) / 4 : 0;
}

/** Multiplier on running costs for your roads. */
export const runningBackground = (s: RailGameState) => (is(s, 'clerk') ? 0.97 : 1);
/** Multiplier on what your household costs. */
export const householdBackground = (s: RailGameState) => (is(s, 'clerk') ? 0.5 : 1);
/** Change in your roads' bond rate. */
export const bondBackground = (s: RailGameState) => (is(s, 'foreign') ? -0.0075 : 0);
/** Multiplier on your lobbyist's effect. */
export const lobbyBackground = (s: RailGameState) => (is(s, 'profiteer') ? 1.25 : is(s, 'foreign') ? 0.8 : 1);
/** Change in the rate on your own note. */
export const loanRateBackground = (s: RailGameState) => (is(s, 'heir') ? -0.01 : is(s, 'speculator') ? 0.02 : 0);
/** Multiplier on what a banker will lend on your note. */
export const loanLimitBackground = (s: RailGameState) => (is(s, 'heir') ? 1.2 : is(s, 'speculator') ? 0.7 : 1);
/** How much better than the tape your own trades go, as a share of the price. */
export const tradeEdge = (s: RailGameState) => (is(s, 'speculator') ? 0.01 : 0);
/** The lowest your notoriety can fade to. */
export const notorietyFloor = (s: RailGameState) => (is(s, 'profiteer') ? PROFITEER_FLOOR : 0);

/** What you owe that no banker will call: the clerk's debt to his old employer. */
export const uncalledDebt = (s: RailGameState) => (is(s, 'clerk') ? CLERK_DEBT : 0);

/** Why no banker will lend to you, if your background is the reason. */
export function creditProblem(state: RailGameState, worth: number): string | null {
  if (is(state, 'clerk') && worth < CLERK_CREDIT) return `No banker knows your name. Be worth ${cur()}${CLERK_CREDIT.toLocaleString('en-US')} and one will.`;
  return null;
}

/** Set a new game up for a background. Mutates the state. */
export function applyBackground(state: RailGameState, id: BackgroundId): void {
  const b = BACKGROUNDS[id];
  state.player!.background = id;
  state.cash = b.cash;
  if (b.backed) state.backers = { capital: b.backed, rate: b.rate ?? 0.06, missed: 0 };
  const p = state.personal;
  if (id === 'heir' && p) {
    p.base = 30;
    p.standing = 30;
  }
  if (id === 'clerk') state.personalLoan = CLERK_DEBT;
  if (id === 'profiteer') state.notoriety = PROFITEER_START;
}

const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;

export function buyOutProblem(state: RailGameState): string | null {
  if (state.finished) return 'The game is over.';
  if (!state.backers) return 'You answer to no one.';
  if (state.cash < state.backers.capital) return `You need ${money(state.backers.capital)} in cash to pay them off.`;
  return null;
}

/** Pay the backers their capital and be your own man. Mutates the state; the caller checks buyOutProblem first. */
export function buyOut(state: RailGameState, news: RailNews[]): void {
  const b = state.backers!;
  const who = backgroundOf(state)?.backers ?? 'your backers';
  state.cash -= b.capital;
  delete state.backers;
  news.push({ kind: 'personal', text: `You pay ${who} ${money(b.capital)}, every ${isMania(state.scenarioId) ? 'penny' : 'dollar'} of the capital, and answer to no one now.` });
}

/** The backers take their money home, selling you up if they must. Mutates the state. */
function recall(state: RailGameState, news: RailNews[], why: string): void {
  const b = state.backers!;
  const who = backgroundOf(state)?.backers ?? 'your backers';
  const sold = state.cash < b.capital ? sellAssets(state, b.capital) : [];
  const paid = Math.min(b.capital, Math.max(0, state.cash));
  state.cash -= paid;
  const left = b.capital - paid;
  delete state.backers;
  // What cannot be found is a debt on your own note.
  if (left > 1) state.personalLoan = (state.personalLoan ?? 0) + left;
  if (state.personal) state.personal.standing = Math.max(0, state.personal.standing - 10);
  news.push({ kind: 'personal', text: `${why} ${who[0]!.toUpperCase()}${who.slice(1)} call${who.startsWith('the London') || who.startsWith('the Paris') || who === 'the syndicate' ? 's' : ''} in the capital. ${sold.length ? `You sell ${sold.join(', ')} and pay` : 'You pay'} ${money(paid)}${left > 1 ? `, and ${money(left)} stands against you as a debt` : ''}. The Street knows by noon.` });
}

/** One month of answering to your family or your backers. Mutates the state. */
export function backgroundMonth(state: RailGameState, news: RailNews[]): void {
  const bg = backgroundOf(state);
  if (!bg || state.finished) return;
  const flags = (state.backgroundFlags ??= {});

  if (bg.id === 'heir') {
    if (state.notoriety < SCANDAL) {
      state.cash += TRUST_INCOME;
      if (flags.cutOff) {
        flags.cutOff = false;
        news.push({ kind: 'personal', text: isMania(state.scenarioId) ? 'The family solicitor writes that your mother is satisfied the talk has died down. The settlement pays again.' : 'The family lawyer writes that your mother is satisfied the talk has died down. The trust pays again.' });
      }
    } else if (!flags.cutOff) {
      flags.cutOff = true;
      news.push({ kind: 'personal', text: `Your mother has read the papers. The family ${isMania(state.scenarioId) ? 'solicitor' : 'lawyer'} calls to say the trustees will pay you nothing more until your name is out of them.` });
    }
    if (state.notoriety >= 60 && !flags.disowned && state.personal) {
      flags.disowned = true;
      state.personal.base = 0;
      news.push({ kind: 'personal', text: 'Your cousin resigns from two boards rather than be asked about you, and your mother lets it be known she is not at home when you call. The family name no longer opens doors for you.' });
    }
  }

  if (bg.id === 'profiteer') state.notoriety = Math.max(state.notoriety, PROFITEER_FLOOR);

  const b = state.backers;
  if (!b) return;
  const who = bg.backers ?? 'your backers';
  if (bg.id === 'foreign') {
    if (state.notoriety >= RECALL) {
      recall(state, news, 'The London house has had the New York papers by the mail steamer, and has read enough.');
      return;
    }
    if (state.notoriety >= SCANDAL && !flags.uneasy) {
      flags.uneasy = true;
      news.push({ kind: 'personal', text: isMania(state.scenarioId) ? 'The London partner of the Paris house asks you to dine, and over the port reads you a letter from Paris: the house is uneasy at what it hears, and trusts it will hear no more.' : 'The New York partner of the London house asks you to dine, and over the port reads you a cable: the house is uneasy at what it hears, and trusts it will hear no more.' });
    } else if (state.notoriety < SCANDAL - 10) flags.uneasy = false;
  }
  if (state.month % 3 !== 0) return;
  const due = backersDue(state);
  if (state.cash >= due) {
    state.cash -= due;
    if (b.missed > 0) news.push({ kind: 'personal', text: `You pay ${who} the quarter's ${money(due)}. They say nothing of the one you missed, and have not forgotten it.` });
    b.missed = 0;
    return;
  }
  b.missed += 1;
  if (b.missed >= MISSED_LIMIT) {
    recall(state, news, `A second quarter passes with nothing for ${who}.`);
    return;
  }
  const plotter = ['Mr. Aspinwall', 'Mr. Phelps', 'Mr. Dodge', 'Mr. Tracy'][Math.floor(hash(`${state.seed}|plotter`) * 4)]!;
  news.push({ kind: 'personal', text: bg.id === 'consortium'
    ? `You have not the ${money(due)} the syndicate is owed this quarter. Three of the backers will wait. ${plotter} is telling the others that another man could do your work, and one more missed payment will prove him right.`
    : `You have not the ${money(due)} the London house is owed this quarter. The New York partner cables home for instructions. Miss another and the capital will be called.` });
}
