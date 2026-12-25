import { CROWN, PLAYER } from './control';
import { germanNow, germanyOf, historyOn } from './germany';
import { CONGRESS, newLegislatures } from './politics';
import { PAR, worldOf, type RailGameState, type RailNews } from './railGame';
import { ANNEXED, REICHSLAND } from './scenarios/germanBorders';

// Borders that move. In October 1866 four governments and a free city go off
// the map in an afternoon. Their railroads pass to Prussia, a concession still
// before them goes to Berlin to be asked for again, and every friend you had
// among their ministers is out of office. In 1871 the Empire takes Alsace and
// the German part of Lorraine, and buys the French company's railroads there
// out of the indemnity.

export const ANNEXATION: readonly [number, number] = [1866, 10];
export const EMPIRE: readonly [number, number] = [1871, 5];

/** What the state railroads that Prussia took are called afterward. */
const TAKEN: Readonly<Record<string, { name: string; short: string }>> = {
  'hanover-state': { name: 'Royal Prussian State Railway, Hanover', short: 'Prussian Hanover' },
  'nassau-state': { name: 'Royal Prussian State Railway, Wiesbaden', short: 'Prussian Nassau' },
};

export const REICH_ROAD = 'alsace';
const REICH_NAME = { name: 'Imperial Railways in Alsace-Lorraine', short: 'Imperial Railways' };

/** Every place a state keeps something under a government's name. */
const BOOKS = ['legislatures', 'lobbyInfluence', 'lobbyGains', 'lobbyManual', 'stateLaws', 'aidActs', 'opinion', 'houses', 'judges', 'partyDrift', 'campaigns'] as const;

/** Move the national body's books to its new name, and drop those of governments that are gone. Mutates the state. */
export function moveBooks(state: RailGameState, was: string, gone: string[]): void {
  for (const b of BOOKS) {
    const book = state[b] as Record<string, unknown> | undefined;
    if (!book) continue;
    // The parties of the new house are seated fresh.
    if (was !== CONGRESS && was in book) {
      if (b !== 'houses' && b !== 'partyDrift') book[CONGRESS] = book[was];
      delete book[was];
    }
    for (const s of gone) delete book[s];
  }
  for (const [name, l] of Object.entries(newLegislatures())) state.legislatures[name] ??= l;
  if (state.lobbyOrders) {
    for (const o of state.lobbyOrders) if (o.state === was) o.state = CONGRESS;
    state.lobbyOrders = state.lobbyOrders.filter((o) => !gone.includes(o.state));
  }
  if (state.stateBills) {
    state.stateBills.open = state.stateBills.open.filter((b) => !gone.includes(b.body));
    if (state.stateBills.queue) state.stateBills.queue = state.stateBills.queue.filter((b) => !gone.includes(b.body));
  }
  // The courts that wanted you are closed too.
  if (state.legal) state.legal.warrants = state.legal.warrants.filter((w) => !gone.includes(w.state));
}

function toPrussia(state: RailGameState, news: RailNews[]): void {
  const gone = Object.keys(ANNEXED);
  const was = CONGRESS;
  const friends = gone.filter((s) => (state.lobbyInfluence?.[s] ?? 0) >= 0.1 || (state.legislatures[s]?.bought ?? 0) > 0 || (state.legislatures[s]?.lobbied ?? 0) > 0);
  germanyOf(state).stage = 1;
  worldOf(state);
  moveBooks(state, was, gone);
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.crown || !(c.crown in ANNEXED)) continue;
    c.crown = 'Prussia';
    if (TAKEN[id]) state.renamed = { ...state.renamed, [id]: { ...TAKEN[id]! } };
  }
  let asked = 0;
  for (const p of state.projects) {
    if (!p.states?.some((s) => s in ANNEXED)) continue;
    p.states = [...new Set(p.states.map((s) => ANNEXED[s] ?? s))];
    if (p.stage === 'charter' && (p.owner ?? PLAYER) === PLAYER) asked += 1;
  }
  news.push({ kind: 'politics', text: 'Hanover, Electoral Hesse, Nassau and the free city of Frankfurt are Prussian provinces from this month, and so are Schleswig and Holstein. Their kings and dukes are pensioned off, and their railroads, taxes and officials now answer to Berlin. Trains run from Aachen to Königsberg without leaving the kingdom.' });
  if (friends.length || asked) {
    news.push({ kind: 'politics', text: `${friends.length ? `The friends you made in ${friends.length > 1 ? `${friends.slice(0, -1).join(', ')} and ${friends.at(-1)}` : friends[0]} are out of office, and what you gave them is gone.` : ''}${friends.length && asked ? ' ' : ''}${asked ? 'A concession you had asked of a government that is no more goes to Berlin to be decided there.' : ''}` });
  }
}

/** Alsace and German Lorraine, with the French company's lines in them, become the Empire's own. Mutates the state. */
function toEmpire(state: RailGameState, news: RailNews[]): void {
  const was = CONGRESS;
  germanyOf(state).stage = 2;
  worldOf(state);
  moveBooks(state, was, []);
  const c = state.companies[REICH_ROAD];
  if (c && c.crown !== REICHSLAND && c.controller !== PLAYER) {
    Object.assign(c, { crown: REICHSLAND, controller: CROWN, stakes: { [CROWN]: c.shares }, bonds: 0, bondInterest: 0, constructionBonds: 0, receivership: 0, distress: false, challenge: false, canvassed: false, dividend: 0, price: PAR / (c.split ?? 1) });
    const mine = state.holdings[REICH_ROAD] ?? 0;
    if (mine > 0) {
      const got = Math.round(mine * c.price);
      state.cash += got;
      delete state.holdings[REICH_ROAD];
      news.push({ kind: 'control', railroad: REICH_ROAD, text: `The Empire pays you par for your ${mine.toLocaleString('en-US')} shares of the Strasbourg and Basel.` });
    }
    state.renamed = { ...state.renamed, [REICH_ROAD]: { ...REICH_NAME } };
    const metz = worldOf(state).network.railroads.get('french-eastern')?.segments.find((s) => (s.from === 'metz' && s.to === 'saarbrucken') || (s.from === 'saarbrucken' && s.to === 'metz'));
    if (metz) {
      state.built = state.built.filter((b) => !(b.railroad === 'french-eastern' && ((b.from === 'metz' && b.to === 'saarbrucken') || (b.from === 'saarbrucken' && b.to === 'metz'))));
      state.built.push({ railroad: REICH_ROAD, from: 'metz', to: 'saarbrucken', miles: metz.miles, opened: metz.opened ?? 1852 });
    }
  }
  news.push({ kind: 'politics', text: 'The peace is signed at Frankfurt on the tenth of May. France gives up Alsace and the German part of Lorraine, and five thousand million francs. Three hundred and twenty-five million of it is taken in railroads, the lines of the Eastern Company in the lost provinces, and they become the property of the Empire. Bismarck has a railroad of his own at last.' });
}

/** The borders move on their dates. Mutates the state. */
export function unionMonth(state: RailGameState, news: RailNews[]): void {
  if (!historyOn(state)) return;
  const at = (d: readonly [number, number]) => d[0] * 12 + d[1] - 1;
  const stage = state.germany?.stage ?? 0;
  if (stage < 1 && germanNow(state) >= at(ANNEXATION)) toPrussia(state, news);
  if ((state.germany?.stage ?? 0) < 2 && germanNow(state) >= at(EMPIRE)) toEmpire(state, news);
}

