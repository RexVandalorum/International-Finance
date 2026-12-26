import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { yourMembers } from './railwayMembers';

// The tunnel to France. Sir Edward Watkin's men were more than a mile out
// under the sea when the Government stopped them in 1882. He took his bill
// back to the House again and again, and it was tried once more in 1907, and
// the soldiers always won. If the South Eastern is yours the bill is yours to
// bring, and the House to talk round. The digging is one of the great works
// (greatWorks.ts).

export interface TunnelBooks {
  /** A bill of yours is ready, and the House will hear it until this month. */
  bill?: number;
  /** The month a bill became law. */
  act?: number;
  /** The month trains first ran through. */
  open?: number;
}

/** The sessions when a bill could be heard. */
export const TUNNEL_BILLS: readonly number[] = [monthAt(1888, 5), monthAt(1907, 2)];
/** What you may spend on lunches, model tunnels and special trains to the workings. */
export const CANVASSES = [0, 40_000, 120_000] as const;
const CANVASS_ODDS: Record<number, number> = { 0: 0, 40_000: 0.1, 120_000: 0.18 };
/** What the House thinks of it before anybody has been given lunch. */
const FEAR = 0.05;
const ODDS_MOST = 0.45;
export const TUNNEL_LIFT = { passengers: 1.16, merchandise: 1.22 };
/** What it brings a company of yours that comes up to London from the other side. */
export const THROUGH_LIFT = { passengers: 1.03, merchandise: 1.04 };

const SOUTH = 'south-eastern';
export const tunnelOf = (state: Pick<RailGameState, 'interest'>): TunnelBooks => state.interest?.tunnel ?? {};
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
/** The company that would dig it: the one with the road to Dover and Folkestone. */
export const tunnelRoad = (state: RailGameState): string => { let road = SOUTH; for (let i = 0; i < 10 && state.merged?.[road]; i++) road = state.merged[road]!; return road; };

/** The odds that the House passes it. Every man of yours on the benches has friends. */
export function tunnelOdds(state: RailGameState, canvass: number): number {
  const mood = Object.values(state.legislatures ?? {}).reduce((n, l) => Math.max(n, l.mood), 0);
  return Math.min(ODDS_MOST, FEAR + (CANVASS_ODDS[canvass] ?? 0) + 0.02 * Math.min(8, yourMembers(state)) + 0.06 * Math.max(0, mood));
}

export function tunnelProblem(state: RailGameState, canvass: number | null): string | null {
  const g = tunnelOf(state);
  if (g.bill === undefined || state.finished || state.companies[tunnelRoad(state)]?.controller !== PLAYER) return 'There is no bill.';
  if (canvass === null) return null;
  if (!(CANVASSES as readonly number[]).includes(canvass)) return 'That is not a sum anyone would notice.';
  return state.companies[tunnelRoad(state)]!.treasury < canvass ? 'The company does not have the cash.' : null;
}

/** Take the bill to a vote with so much spent on it, or leave it in the drawer. The caller checks tunnelProblem. Mutates the state. */
export function voteTunnel(state: RailGameState, canvass: number | null, news: RailNews[]): void {
  const g = (interestOf(state).tunnel ??= {});
  delete g.bill;
  const road = tunnelRoad(state);
  const name = shortOf(state, road);
  if (canvass === null) {
    news.push({ kind: 'politics', railroad: road, text: `You leave the tunnel bill in the drawer. The chalk will keep, and so will the French.` });
    return;
  }
  state.companies[road]!.treasury -= canvass;
  if (hash(`${calendarNow(state)}|${state.seed}|the tunnel vote`) < tunnelOdds(state, canvass)) {
    g.act = calendarNow(state);
    news.push({ pop: 'greatWork', kind: 'politics', railroad: road, text: `The House has passed the Channel Tunnel by eleven votes, at two in the morning, with most of the generals in bed. Your ${name} may dig to France. There is to be a fort over the English end, with a valve in it for letting in the sea, and the key is to be kept at the War Office. The French company will meet you half way.` });
    return;
  }
  state.companies[road]!.price = Math.max(1, Math.round(state.companies[road]!.price * 0.97 * 8) / 8);
  news.push({ kind: 'politics', railroad: road, text: `The House has thrown out the Channel Tunnel. An admiral said that he had always understood the sea to be there for a purpose. ${canvass ? `The ${coin(canvass)} of lunches had been very well spoken of.` : 'Hardly anyone had been asked to lunch.'}` });
}

/** The through trains to Paris are running. */
export const tunnelOpen = (state: Pick<RailGameState, 'interest'>): boolean => tunnelOf(state).open !== undefined;

/** Whether the line from Manchester to Paris is under one hand, and that hand yours. */
export function manchesterToParis(state: RailGameState): boolean {
  let north = 'manchester-sheffield';
  for (let i = 0; i < 10 && state.merged?.[north]; i++) north = state.merged[north]!;
  const yours = (id: string) => state.companies[id]?.controller === PLAYER;
  const r = worldOf(state).network.railroads.get(north);
  return tunnelOpen(state) && yours(tunnelRoad(state)) && yours(north) && !!r?.segments.some((s) => s.from === 'london' || s.to === 'london');
}

/** What the tunnel does for a company's trade. */
export function tunnelLift(state: RailGameState, road: string): { passengers: number; merchandise: number } | undefined {
  if (!tunnelOpen(state)) return undefined;
  if (road === tunnelRoad(state)) return TUNNEL_LIFT;
  const r = worldOf(state).network.railroads.get(road);
  return state.companies[road]?.controller === PLAYER && state.companies[tunnelRoad(state)]?.controller === PLAYER && r?.segments.some((s) => s.from === 'london' || s.to === 'london') ? THROUGH_LIFT : undefined;
}

/** The bill's month. Mutates the state. */
export function tunnelMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId) || !historyOn(state)) return;
  const now = calendarNow(state);
  const g = state.interest?.tunnel;
  const road = tunnelRoad(state);
  const c = state.companies[road];
  if (g?.bill !== undefined && (now >= g.bill || c?.controller !== PLAYER)) delete g.bill;
  if (!TUNNEL_BILLS.includes(now) || g?.act !== undefined || !c || interestOf(state).done.includes(`tunnel-${now}`)) return;
  interestOf(state).done.push(`tunnel-${now}`);
  const early = now === TUNNEL_BILLS[0];
  if (c.controller !== PLAYER) {
    news.push({ kind: 'politics', railroad: road, text: early
      ? 'Sir Edward Watkin has brought his Channel Tunnel back to the House, with Mr. Gladstone speaking for it. It is thrown out by a hundred and forty-two. Lord Randolph Churchill wanted to know which minister would be asked to press the button that drowned everybody, and whether he would do it.'
      : 'There is a new bill for a Channel Tunnel, with electric trains and a viaduct on the French side that the Navy could knock down. The Government has told the House that it would rather not. The bill has been withdrawn before anybody could vote on it.' });
    return;
  }
  (interestOf(state).tunnel ??= {}).bill = now + 2;
  news.push({ pop: 'tunnel', kind: 'politics', railroad: road, text: early
    ? `There are two thousand yards of dry tunnel under the sea off Shakespeare Cliff, begun by the last chairman of your ${shortOf(state, road)} and stopped by the last Government. Mr. Gladstone would speak for a bill to go on with it. Lord Wolseley would speak against, and has a map. What the House needs is to be taken down there and given lunch.`
    : `The Channel Tunnel has come up again. We are friends with the French now, and the trains would be electric. The money could be found in Paris in a morning. Your ${shortOf(state, road)} would dig the English half. The Committee of Imperial Defence has been asked for its opinion, and everyone knows what that is.` });
}
