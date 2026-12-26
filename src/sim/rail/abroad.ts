import { hash } from './executives';
import { bankHelps, HOUSES, type HouseId } from './greatBanks';
import { calendarNow, historyOn } from './datedHistory';
import { isGermany, isJapan } from './era';
import { coin } from './money';
import type { RailGameState, RailNews } from './railGame';

// Railroads abroad. From 1888 German banks build where there is no railroad
// and a government that will sign for its income. The Sultan promises the
// Anatolian Railway so much a year on every kilometer, whatever the trains
// earn, and pledges the tithes of the provinces it runs through. Venezuela
// promises seven percent, and does not pay it. In Shantung there is no
// promise, and there is a garrison. The banks bring these shares out in
// Berlin at a price, and afterward they are bought and sold there like any
// others. What the promise is worth is settled by ambassadors.
//
// The prices and dividends follow the course of these shares as the histories
// describe it. They are not the Exchange's own lists.
//
// Japan has its own from 1906, and they are of another kind. Nobody has asked
// for these railroads who lives beside them. The South Manchuria Railway was
// the Tsar's until the war, and has a strip of land along it that Tokyo
// governs. The sugar company's cane lines run through fields in Taiwan whose
// owners may sell to it and to nobody else. Prices are percent of what has
// been paid on the shares.

export type AbroadId = 'anatolian' | 'venezuela' | 'shantung' | 'baghdad' | 'mantetsu' | 'taiwan' | 'keibin' | 'mangyo';

export interface AbroadSpec {
  name: string;
  short: string;
  /** The bank that brings it out in Berlin. */
  lead?: HouseId;
  /** Brought out in Tokyo. */
  japan?: true;
  /** Asked for a thousand times over, so that what you get of it is drawn (allotment). */
  drawn?: true;
  /** The months it is offered at the issue price, first and last. */
  from: readonly [number, number];
  until: readonly [number, number];
  /** Percent of par. */
  issue: number;
  /** The most of it one man can have, in thalers of face. */
  most: number;
  /** Percent of par, by year and part of a year. */
  quotes: readonly (readonly [year: number, pct: number])[];
  /** Percent a year on par, from each year on. */
  pays: readonly (readonly [year: number, pct: number])[];
  promise: string;
  blurb: string;
}

export const ABROAD: Readonly<Record<AbroadId, AbroadSpec>> = {
  anatolian: {
    name: 'Anatolian Railway', short: 'Anatolian', lead: 'deutsche', from: [1890, 1], until: [1890, 4], issue: 88, most: 5_000_000,
    quotes: [[1890, 88], [1892.95, 90], [1894, 94], [1896.5, 90], [1896.8, 78], [1897.5, 82], [1899, 98], [1900.9, 85], [1902.5, 92], [1904.5, 98], [1906, 118], [1907.8, 112], [1908.5, 116], [1908.8, 104], [1910.5, 118], [1911.8, 110], [1912.9, 102], [1914, 112], [1914.6, 100]],
    pays: [[1890, 4], [1893, 5], [1896, 4.5], [1898, 5], [1905, 5.5], [1908, 5], [1910, 6]],
    promise: 'The Sultan promises 15,000 francs a year on each kilometer, on the tithes of four provinces',
    blurb: 'From the Bosporus over the plateau to Angora, three hundred miles, and at Konya it will be on the road to Baghdad.',
  },
  venezuela: {
    name: 'Great Venezuela Railway', short: 'Venezuela', lead: 'disconto', from: [1891, 5], until: [1891, 8], issue: 100, most: 5_000_000,
    quotes: [[1891.3, 100], [1892.5, 84], [1894.1, 62], [1895.5, 38], [1896.4, 52], [1898, 42], [1899.9, 30], [1902.7, 20], [1903.2, 36], [1905.6, 52], [1908, 66], [1911, 78], [1914.6, 72]],
    pays: [[1891, 5], [1894, 1], [1896, 2.5], [1899, 0], [1905, 2.5], [1908, 4]],
    promise: 'The republic promises seven percent for ninety-nine years',
    blurb: 'Caracas to Valencia through the coast range, a hundred and eleven miles with a tunnel at nearly every one.',
  },
  shantung: {
    name: 'Shantung Railway', short: 'Shantung', lead: 'disconto', from: [1899, 6], until: [1899, 9], issue: 100, most: 5_000_000,
    quotes: [[1899.4, 100], [1900.3, 98], [1900.6, 78], [1902, 90], [1904.4, 101], [1906, 105], [1908, 110], [1910, 130], [1911.8, 116], [1913, 126], [1914.6, 118]],
    pays: [[1899, 4], [1904, 3.25], [1906, 4.25], [1908, 4.75], [1910, 6], [1913, 7]],
    promise: 'Nobody promises anything, and there are three thousand marines at Tsingtao',
    blurb: 'From the new naval port at Tsingtao to Tsinan on the Yellow River, two hundred and forty-five miles, by way of the coal.',
  },
  baghdad: {
    name: 'Baghdad Railway', short: 'Baghdad', lead: 'deutsche', from: [1903, 4], until: [1903, 8], issue: 86, most: 5_000_000,
    quotes: [[1903.2, 86], [1904.8, 90], [1906.5, 92], [1908.5, 90], [1908.8, 76], [1910, 84], [1911.3, 88], [1911.8, 80], [1912.9, 74], [1914.2, 84], [1914.45, 92], [1914.6, 80]],
    pays: [[1903, 4]],
    promise: 'The Sultan promises 11,000 francs a year on each kilometer and 4,500 more to run it',
    blurb: 'From Konya over the Taurus to Mosul, Baghdad and the Gulf, two thousand miles, with two mountain ranges and three great powers in the way.',
  },
  mantetsu: {
    name: 'South Manchuria Railway', short: 'South Manchuria', japan: true, drawn: true, from: [1906, 9], until: [1906, 10], issue: 100, most: 400_000,
    quotes: [[1906.75, 150], [1906.95, 420], [1907.05, 390], [1907.3, 220], [1907.95, 140], [1909, 165], [1911, 200], [1913, 185], [1914.6, 165], [1916, 230], [1918, 310], [1920.15, 430], [1920.4, 240], [1922, 235], [1923.7, 230], [1924.5, 205], [1927.2, 240], [1927.4, 205], [1929.3, 225], [1930.1, 165], [1930.8, 105], [1931.65, 78], [1931.75, 72], [1932.2, 108], [1933.2, 138], [1934.2, 126], [1936.2, 108], [1937.2, 118], [1937.7, 102], [1939, 122], [1940.5, 134], [1941.65, 118], [1942.2, 132], [1944.5, 126], [1945.3, 104], [1945.6, 82]],
    pays: [[1906, 6], [1910, 7], [1913, 8], [1918, 10], [1927, 11], [1930, 8], [1931, 6], [1933, 8]],
    promise: 'The government holds half of it, and promises the public six percent',
    blurb: 'Dalian to Changchun, four hundred and forty miles, with the coal mine at Fushun, a harbor, hotels, and the policing of a strip of China on both sides of the track. It was the Tsar\'s until last year. China was asked to sign.',
  },
  taiwan: {
    name: 'Taiwan Sugar', short: 'Taiwan Sugar', japan: true, from: [1906, 11], until: [1907, 1], issue: 130, most: 300_000,
    quotes: [[1906.9, 130], [1907.05, 165], [1907.9, 115], [1909.5, 160], [1912, 185], [1914.6, 170], [1916.5, 290], [1918.5, 420], [1920.15, 760], [1920.4, 330], [1921.5, 240], [1923.7, 250], [1924.5, 240], [1927.2, 270], [1927.4, 215], [1929.3, 225], [1930.1, 180], [1930.8, 125], [1931.75, 105], [1932.9, 165], [1934.2, 196], [1937.2, 226], [1938, 190], [1940.3, 204], [1942.2, 176], [1944.2, 142], [1945, 84], [1945.6, 40]],
    pays: [[1906, 10], [1910, 12], [1915, 15], [1917, 30], [1920, 60], [1921, 20], [1922, 12], [1925, 15], [1930, 11], [1931, 8], [1933, 11], [1941, 9], [1944, 5]],
    promise: 'The Government General fixes who may buy the cane, and at what price',
    blurb: 'The Mitsui\'s mills at the south of the island, and three hundred miles of narrow railroad through the cane. A farmer there has a saying that the greatest fool is the one who grows cane for the company to weigh.',
  },
  keibin: {
    name: 'Chosen Light Railway', short: 'Chosen Light', japan: true, from: [1916, 3], until: [1916, 5], issue: 100, most: 250_000,
    quotes: [[1916.2, 100], [1917.5, 112], [1918.5, 122], [1920.15, 150], [1920.4, 92], [1922, 96], [1923.7, 101], [1927.2, 104], [1927.4, 95], [1930.8, 78], [1931.75, 72], [1933, 92], [1937.2, 106], [1941.6, 98], [1944.5, 94], [1945.6, 62]],
    pays: [[1916, 7], [1919, 8]],
    promise: 'The Government General of Korea makes it up to seven percent, and then to eight',
    blurb: 'Taegu to the sea at Pohang, on two foot six. The land was taken at the Government General\'s own valuation, as land in Korea has been since 1910.',
  },
  mangyo: {
    name: 'Manchuria Heavy Industries', short: 'Manchuria Heavy', japan: true, from: [1937, 12], until: [1938, 2], issue: 116, most: 2_000_000,
    quotes: [[1937.9, 116], [1938.8, 132], [1939.6, 124], [1940.6, 108], [1941.65, 92], [1942.2, 104], [1943, 96], [1944.5, 88], [1945.3, 66], [1945.6, 44]],
    pays: [[1937, 10], [1941, 8], [1943, 6]],
    promise: 'The government of Manchukuo holds half of it, takes half as much as you do, and promises six percent',
    blurb: 'Mr. Ayukawa has moved the whole of Nissan to Manchuria, at the army\'s invitation, to make steel, trucks and airplanes there with American money. The iron, the coal and the land were other people\'s. The Americans have not sent the money.',
  },
};
export const ABROAD_IDS = (Object.keys(ABROAD) as AbroadId[]).filter((id) => !ABROAD[id].japan);
const JAPANESE_IDS = (Object.keys(ABROAD) as AbroadId[]).filter((id) => ABROAD[id].japan);
/** Those dealt in where the game is played. */
export const abroadIds = (state: Pick<RailGameState, 'scenarioId'>): readonly AbroadId[] => (isJapan(state.scenarioId) ? JAPANESE_IDS : isGermany(state.scenarioId) ? ABROAD_IDS : []);
export const abroadBook = (state: Pick<RailGameState, 'germany' | 'japan'>): Abroad | undefined => (state.germany ?? state.japan)?.abroad;

/** The two times the Sultan's terms are open, and what they are for. */
export type ConcessionId = 'konya' | 'gulf';
export type ConcessionAnswer = 'take' | 'press' | 'gift';
export const CONCESSIONS: Readonly<Record<ConcessionId, { at: readonly [number, number]; months: number; paper: AbroadId; name: string }>> = {
  konya: { at: [1893, 2], months: 3, paper: 'anatolian', name: 'the line to Konya' },
  gulf: { at: [1903, 3], months: 3, paper: 'baghdad', name: 'the line to Baghdad' },
};
export const CONCESSION_IDS = Object.keys(CONCESSIONS) as ConcessionId[];

export interface Abroad {
  held: Partial<Record<AbroadId, { face: number; cost: number; paid: number }>>;
  /** Points on the dividend won, or lost, over the Sultan's first offer. */
  won: Partial<Record<AbroadId, number>>;
  /** Terms waiting for your word, until this month. */
  open?: { id: ConcessionId; until: number };
}

/** The least lot, in thalers of face, and what a sale or a purchase costs in points. */
export const ABROAD_LOT = 10_000;
const YEN_LOT = 1_000;
export const abroadLot = (state: Pick<RailGameState, 'scenarioId'>): number => (isJapan(state.scenarioId) ? YEN_LOT : ABROAD_LOT);
const TURN = 1.25;
/** Held by a member of the syndicate who is asked about its terms. */
export const HEARD_FACE = 100_000;
/** What a house bank that leads the issue takes off the price, and how much more it lets you have. */
export const BANK_POINTS = 3;
const BANK_MORE = 2;
/** What each answer is worth, in points on the dividend. */
export const TERMS = { take: 0.5, won: 1.25, lost: 0 } as const;
const PRESS_ODDS = 0.5;
const GIFT_ODDS = 0.8;
/** What a gift at the Porte costs, on the face of your shares, and the least. */
const GIFT_PART = 0.04;
const GIFT_LEAST = 20_000;
/** A point on the dividend is worth so many on the price. */
const POINTS = 7;

const no = ([y, m]: readonly [number, number]) => y * 12 + m - 1;

export const abroadOpen = (state: RailGameState): boolean => historyOn(state) && abroadIds(state).some((id) => calendarNow(state) >= no(ABROAD[id].from));

/** Whether these shares can be had yet, and whether they are still at the issue price. */
export function stageOfIssue(state: RailGameState, id: AbroadId): 'none' | 'issue' | 'open' {
  const now = calendarNow(state);
  if (!historyOn(state) || !abroadIds(state).includes(id) || now < no(ABROAD[id].from)) return 'none';
  return now <= no(ABROAD[id].until) ? 'issue' : 'open';
}

function along(t: readonly (readonly [number, number])[], x: number): number {
  if (x <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [x1, y1] = t[i]!;
    if (x > x1) continue;
    const [x0, y0] = t[i - 1]!;
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return t[t.length - 1]![1];
}

/** What the Berlin Exchange gives for it, percent of par. */
export function abroadQuote(state: RailGameState, id: AbroadId): number {
  const now = calendarNow(state);
  if (stageOfIssue(state, id) === 'issue') return ABROAD[id].issue;
  const wobble = (hash(`${state.seed}|abroad|${id}|${now}`) - 0.5) * 0.04;
  const won = (abroadBook(state)?.won[id] ?? 0) * POINTS;
  return Math.max(4, Math.round((along(ABROAD[id].quotes, now / 12) + won) * (1 + 0.3 * (state.market - 1) + wobble) * 4) / 4);
}

/** What it pays a year, percent of par. */
export function abroadPays(state: RailGameState, id: AbroadId): number {
  const y = Math.floor(calendarNow(state) / 12);
  const row = [...ABROAD[id].pays].reverse().find(([from]) => from <= y);
  return Math.max(0, (row?.[1] ?? 0) + (abroadBook(state)?.won[id] ?? 0));
}

export const abroadHeld = (state: Pick<RailGameState, 'germany' | 'japan'>, id: AbroadId): number => abroadBook(state)?.held[id]?.face ?? 0;

const leads = (state: RailGameState, id: AbroadId) => !ABROAD[id].japan && !!bankHelps(state, ABROAD[id].lead === 'deutsche' ? 'anatolia' : 'overseas');
export const abroadMost = (state: RailGameState, id: AbroadId): number => ABROAD[id].most * (leads(state, id) ? BANK_MORE : 1);

/** What you pay for it, and what you get for it, percent of par. */
export function abroadBuyAt(state: RailGameState, id: AbroadId): number {
  return stageOfIssue(state, id) === 'issue' ? ABROAD[id].issue - (leads(state, id) ? BANK_POINTS : 0) : abroadQuote(state, id) + TURN;
}
export const abroadSellAt = (state: RailGameState, id: AbroadId): number => Math.max(2, abroadQuote(state, id) - TURN);

export function abroadProblem(state: RailGameState, id: AbroadId, face: number): string | null {
  if (!ABROAD[id]) return 'No such railroad.';
  if (state.finished) return 'The game is over.';
  if (stageOfIssue(state, id) === 'none') return 'It has not been brought out.';
  if (!Number.isInteger(face / abroadLot(state)) || face === 0) return 'Not a round lot.';
  const held = abroadHeld(state, id);
  if (ABROAD[id].drawn && stageOfIssue(state, id) === 'issue') return 'The shares are not given out yet.';
  if (face < 0) return -face > held ? 'You do not hold so much.' : null;
  if (held + face > abroadMost(state, id)) return ABROAD[id].japan ? `No one man may have more than ${coin(abroadMost(state, id))}.` : `The syndicate lets no one have more than ${coin(abroadMost(state, id))}.`;
  const cost = (face * abroadBuyAt(state, id)) / 100;
  return state.cash < cost ? `Takes ${coin(cost)}.` : null;
}

/** Buy its shares, or sell them where the face is negative. The caller checks abroadProblem. Mutates the state. */
export function tradeAbroad(state: RailGameState, id: AbroadId, face: number, news: RailNews[]): void {
  const a = ((state.germany ?? state.japan)!.abroad ??= { held: {}, won: {} });
  const h = (a.held[id] ??= { face: 0, cost: 0, paid: 0 });
  if (face > 0) {
    const cost = Math.round((face * abroadBuyAt(state, id)) / 100);
    state.cash -= cost;
    h.face += face;
    h.cost += cost;
    news.push({ kind: 'personal', tab: 'industry', text: `You take ${coin(face)} of ${ABROAD[id].name} shares at ${abroadBuyAt(state, id)}.` });
    return;
  }
  const at = abroadSellAt(state, id);
  state.cash += Math.round((-face * at) / 100);
  h.cost = Math.round(h.cost * (1 + face / h.face));
  h.face += face;
  if (h.face <= 0) delete a.held[id];
  news.push({ kind: 'personal', tab: 'industry', text: `You sell ${coin(-face)} of ${ABROAD[id].name} shares at ${at}.` });
}

/** What they would fetch today. */
export const abroadWorth = (state: RailGameState): number => (abroadBook(state) ? abroadIds(state).reduce((s, id) => s + (abroadHeld(state, id) * abroadSellAt(state, id)) / 100, 0) : 0);

// The drawing for the South Manchuria.

export type Allotment = 'name' | 'friend';
/** What a thousand yen's deposit draws, what a friend in the founding committee can find, what he costs, and the odds of him. */
export const DRAWN = 1_000;
export const FOUND = 30_000;
export const FRIEND_COST = 4_000;
export const FRIEND_ODDS = 0.65;

export function allotmentProblem(state: RailGameState, how: Allotment): string | null {
  if (stageOfIssue(state, 'mantetsu') !== 'issue' || state.finished) return 'The book is closed.';
  if (state.japan?.done.includes('allotted')) return 'You have asked already.';
  const cost = how === 'friend' ? FOUND + FRIEND_COST : DRAWN;
  return state.cash < cost ? `Takes ${coin(cost)}.` : null;
}

/** Ask for shares with everybody else, or by the side door. The caller checks allotmentProblem. Mutates the state. */
export function askAllotment(state: RailGameState, how: Allotment, news: RailNews[]): void {
  const g = state.japan!;
  g.done.push('allotted');
  const got = how === 'name' ? DRAWN : hash(`${state.seed}|mantetsu`) < FRIEND_ODDS ? FOUND : 0;
  if (how === 'friend') {
    state.cash -= FRIEND_COST;
    state.notoriety = Math.min(100, state.notoriety + (got ? 1 : 3));
  }
  if (got) {
    const a = (g.abroad ??= { held: {}, won: {} });
    a.held.mantetsu = { face: got, cost: got, paid: 0 };
    state.cash -= got;
  }
  news.push({ kind: 'personal', tab: 'industry', text: how === 'name'
    ? `You asked for ${coin(DRAWN * 1000)} of the South Manchuria with everybody else, and have been given ${coin(DRAWN)}. A stranger on the steps has offered you four times that.`
    : got ? `A gentleman on the founding committee finds that ${coin(got)} of the South Manchuria was put down to a man who does not exist. It is put down to you.` : 'The gentleman on the founding committee has taken your present and been taken off the founding committee.' });
}

// The Sultan's terms.

export const giftCost = (state: RailGameState): number => Math.max(GIFT_LEAST, Math.round((abroadHeld(state, 'anatolian') * GIFT_PART) / 1000) * 1000);
export function termsOdds(state: RailGameState, answer: ConcessionAnswer): number {
  return answer === 'take' ? 1 : Math.min(0.95, (answer === 'gift' ? GIFT_ODDS : PRESS_ODDS) + (bankHelps(state, 'anatolia') ? 0.1 : 0));
}

export function concessionProblem(state: RailGameState, answer: ConcessionAnswer): string | null {
  if (!state.germany?.abroad?.open || state.finished) return 'There are no terms to answer.';
  return answer === 'gift' && state.cash < giftCost(state) ? `Takes ${coin(giftCost(state))}.` : null;
}

/** Give your word on the terms. The caller checks concessionProblem. Mutates the state. */
export function answerConcession(state: RailGameState, answer: ConcessionAnswer, news: RailNews[]): void {
  const a = state.germany!.abroad!;
  const { id } = a.open!;
  const c = CONCESSIONS[id];
  delete a.open;
  const won = answer === 'take' ? null : hash(`${state.seed}|sultan|${id}|${answer}`) < termsOdds(state, answer);
  if (answer === 'gift') {
    state.cash -= giftCost(state);
    state.notoriety = Math.min(100, state.notoriety + (won ? 2 : 6));
  }
  a.won[c.paper] = (a.won[c.paper] ?? 0) + (won === null ? TERMS.take : won ? TERMS.won : TERMS.lost);
  news.push({
    kind: 'politics', tab: 'industry',
    text: won === null ? `The syndicate takes the Sultan's terms for ${c.name}. They are not the best that could have been had, and they are signed.`
      : answer === 'press' ? (won ? `The ambassador has seen the Sultan alone, and the guarantee for ${c.name} is raised. Paris and Petersburg have both protested.` : `The ambassador pressed too hard. The Sultan has let the French ambassador know what was asked, and signs ${c.name} at the lowest figure.`)
        : won ? `Certain gentlemen at the Porte have been remembered, and the guarantee for ${c.name} is raised. The money is in the books under survey costs.` : `The gentleman who took your gift has been sent to govern the Yemen, and his successor has told the newspapers. ${c.name.replace(/^t/, 'T')} is signed at the lowest figure.`,
  });
}

/** Railroads abroad, by the month: issues brought out, dividends paid, and terms put to you. Mutates the state. */
export function abroadMonth(state: RailGameState, news: RailNews[]): void {
  if (!abroadOpen(state)) return;
  const g = (state.germany ?? state.japan)!;
  const now = calendarNow(state);
  for (const id of abroadIds(state)) {
    const spec = ABROAD[id];
    const k = `abroad-${id}`;
    if (now >= no(spec.from) && !g.done.includes(k)) {
      g.done.push(k);
      if (now > no(spec.until)) continue;
      const lead = spec.lead ? `The ${HOUSES[spec.lead].name} brings` : 'Tokyo bankers bring';
      const easy = state.cash >= (abroadLot(state) * 10 * spec.issue) / 100;
      news.push({
        ...(easy ? { pop: 'abroad' as const, abroad: id } : {}), kind: 'market', tab: 'industry',
        text: spec.drawn ? `The public may have ninety-nine thousand shares of the ${spec.name}, at twenty yen down. ${spec.blurb} By the end of the first week people have asked for a thousand times what there is.` : `${lead} out the shares of the ${spec.name} at ${spec.issue}. ${spec.blurb} ${spec.promise}.`,
      });
    }
  }
  const a = g.abroad;
  if (!a) return;
  if (a.open && now > a.open.until) answerConcession(state, 'take', news);
  if (isGermany(state.scenarioId)) for (const id of CONCESSION_IDS) {
    const c = CONCESSIONS[id];
    if (now !== no(c.at) || g.done.includes(id)) continue;
    g.done.push(id);
    if (abroadHeld(state, 'anatolian') < HEARD_FACE) continue;
    a.open = { id, until: now + c.months - 1 };
    news.push({
      pop: 'sultan', kind: 'politics', tab: 'industry',
      text: id === 'konya'
        ? 'The Sultan will give the Anatolian Railway a second line, from Eskishehir to Konya, and he has named his figure for it. The Deutsche Bank asks the men in its syndicate whether to sign.'
        : 'The Sultan has signed a concession for the railroad to Baghdad. The guarantee is still to be filled in. The English have looked at it and gone home, and the Deutsche Bank asks the men in its syndicate how hard to press.',
    });
  }
  if (state.month !== 1 && state.month !== 7) return;
  for (const id of abroadIds(state)) {
    const h = a.held[id];
    if (!h) continue;
    const got = Math.round((h.face * abroadPays(state, id)) / 200);
    if (got <= 0) continue;
    state.cash += got;
    h.paid += got;
  }
}
