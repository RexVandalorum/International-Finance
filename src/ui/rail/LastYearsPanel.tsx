import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { PLAYER } from '../../sim/rail/control';
import { isInterest } from '../../sim/rail/era';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { HELD_MONTHS, menOf, menProblem, MEN_ANSWERS, ONE_DAY, PEACE_RATES, refusedOdds, TAFF_DAMAGES, TWO_DAYS, yourLines, type MenAnswer, type MenQuestion } from '../../sim/rail/railwaymen';
import {
  actsOpen, actsProblem, ACTS_PRICE, busesProblem, BUSES_FROM, BUSES_LEAVE, BUSES_PRICE, electricCost, electricGain, electricProblem, ELECTRIC_ASKED, ELECTRIC_MONTHS, londonShare, tubesOf, YOUR_PART,
} from '../../sim/rail/tubes';
import { CANVASSES, tunnelOdds, tunnelOf, tunnelProblem, tunnelRoad } from '../../sim/rail/tunnel';
import { calendarNow } from '../../sim/rail/datedHistory';

// The last years of The Railway Interest: steam and electricity under London,
// the Acts that Mr. Yerkes came for, the omnibuses, the railwaymen's unions,
// and the bill for a tunnel to France. Each question comes in a popup, and
// stays on the page where it belongs until it is answered.

interface Props { game: RailGameState; act: (a: RailAction) => void; panel?: boolean }
type RoadProps = Props & { railroad: string };

const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;
const look = (panel?: boolean) => ({ row: panel ? 'found-row wraps' : 'defect-bids', button: panel ? 'secondary' : 'bevel' });

// --- The railwaymen -----------------------------------------------------------

const MEN_LABEL: Record<MenQuestion, Partial<Record<MenAnswer, string>>> = {
  taff: { sue: 'Break It, and Sue', settle: 'Give Them Their Rise' },
  grades: { recognize: 'Recognize the Union', boards: 'Agree to Boards', refuse: 'Refuse' },
  strike: { settle: 'Sign with the Rest', recognize: 'Recognize the Unions', hold: 'Hold Out' },
};
const RISES = 'Wages go up 5%';

/** What the men are asking, for every company of yours at once. */
export function MenAnswers({ game, act, panel }: Props) {
  const ask = menOf(game).ask;
  if (!ask || menProblem(game, MEN_ANSWERS[ask.kind][0]!)) return null;
  const { row, button } = look(panel);
  const odds = Math.max(0, ...yourLines(game).map((id) => refusedOdds(game, id)));
  const tips: Record<MenQuestion, Partial<Record<MenAnswer, string>>> = {
    taff: {
      sue: bullets('A month of strike on the Taff Vale', `If the judges agree, ${formatDollars(TAFF_DAMAGES)} for the company next summer`, 'Then no union dares to strike, until Parliament changes the law'),
      settle: bullets(`${RISES} on the Taff Vale`, 'The coal moves again', 'The union is never taken to court'),
    },
    grades: {
      recognize: bullets(`${RISES} on every line of yours`, 'Its men strike half as often', 'They will be first back to work in any quarrel'),
      boards: bullets('Nothing to pay now, and what the arbitrators say in 1909', 'Fewer strikes'),
      refuse: bullets('Nothing to pay', `Up to ${formatPct(odds, 0)} chance of a strike on each line by Christmas`, 'The men are readier to strike from now on'),
    },
    strike: {
      settle: bullets(`${formatPct(TWO_DAYS, 0)} of a month's receipts`, `${RISES}`, 'Fewer strikes from now on'),
      recognize: bullets(`${formatPct(ONE_DAY, 0)} of a month's receipts, as your trains are first to run`, `${RISES} where the union was not recognized already`, 'Its men strike half as often'),
      hold: bullets(`Your trains stop for ${HELD_MONTHS} months`, 'Wages stay where they are', 'The men are readier to strike from now on', 'Your name suffers'),
    },
  };
  return (
    <div className={row} role="group" aria-label="Answer the men">
      {MEN_ANSWERS[ask.kind].map((a) => <button key={a} className={button} data-tip={tips[ask.kind][a]} onClick={() => act({ type: 'railwaymen', answer: a })}>{MEN_LABEL[ask.kind][a]}</button>)}
    </div>
  );
}

const SAID: Record<string, string> = { recognize: 'You have recognized the union.', boards: 'Your men have their conciliation boards.', refuse: 'You will not see the union.', settle: 'Your men have their conciliation boards.', hold: 'You held out in 1911, and the men have not forgotten.' };

/** The question, on the Labor page of any company of yours. */
export function MenSection({ game, act, railroad }: RoadProps) {
  if (!isInterest(game.scenarioId) || game.companies[railroad]?.controller !== PLAYER) return null;
  const g = menOf(game);
  const said = g.strike ?? g.grades;
  if (!g.ask && !said) return null;
  return (
    <>
      <h4>The Unions<Help topic="railwaymen" /></h4>
      {g.ask ? <MenAnswers game={game} act={act} panel /> : <p className="small">{SAID[said!]}</p>}
      {g.strike && <p className="quiet small" data-tip={`The Act of 1913 lets every company put ${formatPct(PEACE_RATES, 0)} on its rates`}>Rates may rise for it in July 1913.</p>}
    </>
  );
}

// --- Steam and electricity ----------------------------------------------------

export function ElectricAnswers({ game, act, railroad, panel }: RoadProps) {
  const cost = electricCost(game, railroad);
  if (!cost || tubesOf(game).works?.[railroad] || game.companies[railroad]?.controller !== PLAYER) return null;
  const { row, button } = look(panel);
  const cash = electricProblem(game, railroad);
  const loan = electricProblem(game, railroad, true);
  const gain = electricGain(game, railroad);
  const same = [`About ${formatDollarsCompact(gain)} a year more in fares at today's trade`, 'Every year with steam costs you more riders'];
  return (
    <div className={row} role="group" aria-label="Do away with steam">
      <button className={button} disabled={!!cash} data-tip={cash ?? bullets(`${formatDollars(cost)} from the treasury over ${ELECTRIC_MONTHS / 12} years`, ...same)} onClick={() => act({ type: 'electrifyLondon', railroad })}>Electrify for {formatDollarsCompact(cost)}</button>
      <button className={button} disabled={!!loan} data-tip={loan ?? bullets('Seven tenths of it on debentures at 4.5%', ...same)} onClick={() => act({ type: 'electrifyLondon', railroad, borrow: true })}>Borrow for It</button>
    </div>
  );
}

function ElectricDesk({ game, act, railroad }: RoadProps) {
  const work = tubesOf(game).works?.[railroad];
  if (calendarNow(game) < ELECTRIC_ASKED - 24 || (!work && !electricCost(game, railroad))) return null;
  return (
    <>
      <h3>Steam under London<Help topic="tubes" /></h3>
      {work ? <p className="small" data-tip={`${formatDollars(work.spent)} of ${formatDollars(work.cost)}`}>Going electric, {formatPct(work.spent / work.cost, 0)} done, by {when(work.due)}.</p> : <ElectricAnswers game={game} act={act} railroad={railroad} panel />}
    </>
  );
}

// --- The Acts and the omnibuses -----------------------------------------------

export function ActsAnswer({ game, act, panel }: Props) {
  if (!actsOpen(game)) return null;
  const { row, button } = look(panel);
  const why = actsProblem(game);
  return (
    <div className={row} role="group" aria-label="Three Acts for tubes">
      <button className={button} disabled={!!why} data-tip={why ?? bullets(`${formatDollars(ACTS_PRICE)} of your own`, 'In April 1902 a company of £5,000,000 is floated with you in the chair', `You take up to ${formatPct(YOUR_PART, 0)} of it, with a tenth paid down`, 'Mr. Yerkes goes without')} onClick={() => act({ type: 'tubeActs' })}>Buy the Acts for {formatDollarsCompact(ACTS_PRICE)}</button>
    </div>
  );
}

export function BusesAnswer({ game, act, railroad, panel }: RoadProps) {
  if (tubesOf(game).buses || game.companies[railroad]?.controller !== PLAYER) return null;
  const { row, button } = look(panel);
  const why = busesProblem(game, railroad);
  return (
    <div className={row} role="group" aria-label="The omnibuses">
      <button className={button} disabled={!!why} data-tip={why ?? bullets(`${formatDollars(BUSES_PRICE)} from the treasury`, `They leave about ${formatDollarsCompact(BUSES_LEAVE)} a year`, 'And stop taking passengers from your lines')} onClick={() => act({ type: 'buyBuses', railroad })}>Buy the General for {formatDollarsCompact(BUSES_PRICE)}</button>
    </div>
  );
}

/** What London has for sale, under its page. */
export function LondonOffers({ game, act }: Props) {
  const buses = tubesOf(game).buses;
  const road = calendarNow(game) >= BUSES_FROM && !buses ? Object.keys(game.companies).filter((id) => game.companies[id]!.controller === PLAYER && londonShare(game, id) > 0).sort((a, b) => londonShare(game, b) - londonShare(game, a))[0] : undefined;
  const acts = actsOpen(game);
  const mine = tubesOf(game).acts === 'yours' && !game.companies['underground-electric'] && calendarNow(game) < 1902 * 12 + 4;
  if (!acts && !road && !mine) return null;
  return (
    <>
      {(acts || mine) && <h3>Three Acts for Tubes<Help topic="tubes" /></h3>}
      {acts && <ActsAnswer game={game} act={act} panel />}
      {mine && <p className="small">Yours. The company comes out in April 1902.</p>}
      {road && <><h3>The Omnibuses<Help topic="tubes" /></h3><BusesAnswer game={game} act={act} railroad={road} panel /></>}
    </>
  );
}

// --- The tunnel to France -----------------------------------------------------

export function TunnelAnswers({ game, act, panel }: Props) {
  if (tunnelProblem(game, null)) return null;
  const { row, button } = look(panel);
  return (
    <div className={row} role="group" aria-label="The Channel Tunnel bill">
      {CANVASSES.map((sum) => {
        const why = tunnelProblem(game, sum);
        return <button key={sum} className={button} disabled={!!why} data-tip={why ?? bullets(sum > 0 ? `${formatDollars(sum)} from the treasury on members and their wives` : 'Costs nothing', `${formatPct(tunnelOdds(game, sum), 0)} chance that the House passes it`, 'Railway men of yours in the House help')} onClick={() => act({ type: 'tunnelBill', canvass: sum })}>{sum ? `Give ${formatDollarsCompact(sum)} of Lunches` : 'Put It to the Vote'}</button>;
      })}
      <button className={button} data-tip="It may be a long time before it comes up again" onClick={() => act({ type: 'tunnelBill', canvass: null })}>Leave It</button>
    </div>
  );
}

function TunnelDesk({ game, act, railroad }: RoadProps) {
  if (tunnelRoad(game) !== railroad || tunnelOf(game).bill === undefined) return null;
  return <><h3>The Channel Tunnel<Help topic="tunnel" /></h3><TunnelAnswers game={game} act={act} panel /></>;
}

/** What a company of yours can do with these years, under its property. */
export function LastYearsDesks(p: RoadProps) {
  if (!isInterest(p.game.scenarioId) || p.game.companies[p.railroad]?.controller !== PLAYER) return null;
  return <><ElectricDesk {...p} /><TunnelDesk {...p} /></>;
}
