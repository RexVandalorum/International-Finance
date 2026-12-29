import { backlashOf, calmCost, calmProblem, CALMS, heatIn, heatTarget, heatWord, markup, RESTLESS, type Calm } from '../../sim/rail/backlash';
import { hasBlocs } from '../../sim/rail/blocs';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { CONGRESS, LEGISLATURES } from '../../sim/rail/politics';
import { formatDollars, formatDollarsCompact } from '../format';
import { bullets, type ActionTile } from './ActionTiles';
import { shortName } from './LegislatureMap';

const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** What angers a state, heaviest first, and which way it is going. */
function causes(game: RailGameState, body: string): string[] {
  const { target, why } = heatTarget(game, body);
  const heat = heatIn(game, body);
  const by = [
    [why.name, 'Your bad name'],
    [why.money, 'The money you spend on the house'],
    [why.public, 'Your rates, wrecks and strikes'],
    [why.hold, 'Your hold on the freight'],
  ] as const;
  return [
    ...[...by].filter(([n]) => n >= 0.03).sort((a, b) => b[0] - a[0]).map(([, w]) => w),
    ...(heat < 0.02 && target < 0.02 ? [] : [target > heat + 0.03 ? 'Rising' : target < heat - 0.03 ? 'Cooling' : 'Holding steady']),
  ];
}

const trouble = (game: RailGameState, body: string): string | undefined => {
  const e = backlashOf(game, body);
  return e?.probe ? `inquiry, ${e.probe} mo.` : e?.drive ? `reform, ${e.drive} mo.` : undefined;
};

/** How angry a state is with you, and what that and your spending have done to its prices. */
export function backlashFigures(game: RailGameState, body: string) {
  if (!hasBlocs(game, body)) return [];
  const heat = heatIn(game, body);
  const up = Math.round((markup(game, body) - 1) * 100);
  return [
    {
      label: 'Backlash', value: heatWord(heat), sub: trouble(game, body), tone: heat >= RESTLESS ? 'down' as const : undefined,
      tip: bullets(...causes(game, body), !!backlashOf(game, body)?.probe && 'A committee is looking into your influence', !!backlashOf(game, body)?.drive && 'A reform drive is on', 'Anger cools the house, brings in reformers and committees, and passes if you leave the place alone'),
    },
    {
      label: 'Prices Here', value: up ? `+${up}%` : 'as usual', tone: up >= 40 ? 'down' as const : undefined,
      tip: 'What members, officials and moves cost you, and how much less your lobbyist does with his money. It rises as you spend here and eases within the year',
    },
  ];
}

/** The two ways to cool a state, beyond leaving it alone. */
export function CalmButtons({ game, act, body }: { game: RailGameState; act: (a: RailAction) => void; body: string }) {
  if (!hasBlocs(game, body)) return null;
  return (Object.keys(CALMS) as Calm[]).filter((m) => !(m === 'works' && body === CONGRESS)).map((m) => {
    const why = calmProblem(game, body, m);
    const cost = calmCost(game, body, m);
    return (
      <button key={m} className="state-action" disabled={!!why} onClick={() => act({ type: 'calm', body, move: m })}
        data-tip={`${m === 'works' ? `Give the state a school for ${formatDollars(cost)}. It takes a good part of the anger off and the public thinks better of you. Once a year.` : `Have the papers put your side for ${formatDollars(cost)}. It takes a little of the anger off, unless the payment is traced. Once in ${months(CALMS.papers.every)}.`}${why ? ` (${why})` : ''}`}>
        {CALMS[m].label} {formatDollarsCompact(cost)}
      </button>
    );
  });
}

/** Each state in a temper, for the Politics drawer. */
export function backlashTiles(game: RailGameState, act: (a: RailAction) => void): ActionTile[] {
  return Object.keys(game.backlash ?? {}).filter((b) => LEGISLATURES[b] && hasBlocs(game, b)).filter((b) => heatIn(game, b) >= RESTLESS || trouble(game, b)).sort((a, b) => heatIn(game, b) - heatIn(game, a)).map((body) => {
    const e = backlashOf(game, body)!;
    const at = body === CONGRESS ? CONGRESS : body;
    return {
      id: `backlash:${body}`, kind: 'suit', icon: e.probe ? 'law' : 'newspaper',
      title: `${e.probe ? 'Inquiry' : e.drive ? 'Reform Drive' : 'Backlash'}, ${body === CONGRESS ? 'Cong.' : shortName(body)}`,
      sub: `${heatWord(e.heat)}${e.probe ? ` · ${e.probe} mo.` : e.drive ? ` · ${e.drive} mo.` : ''}`,
      tip: bullets(`${at.replace(/^./, (c) => c.toUpperCase())} is ${heatWord(e.heat)}`, ...causes(game, body),
        !!e.probe && `A committee reports in ${months(e.probe)}, and secret payments leak more easily until then`,
        !!e.drive && 'The drive cools the house, works for bad bills and turns out men you pay',
        'Click to act'),
      flag: e.probe ? 'Committee sitting' : e.drive ? 'Reformers at work' : null,
      body: <div className="state-actions"><CalmButtons game={game} act={act} body={body} /></div>,
    };
  });
}
