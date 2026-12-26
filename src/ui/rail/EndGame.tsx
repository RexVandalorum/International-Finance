import { exploits, playerRank, standings, verdict } from '../../sim/rail/ending';
import { lastDays } from '../../sim/rail/japanEnds';
import { saleVerdict } from '../../sim/rail/theSale';
import { getRailScenario, MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { formatDollars } from '../format';
import { Swatch } from './RailDetail';
import { baronColor, playerColor } from './selection';

const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

/** The summing up when a scenario ends: your career, and where you stand among the barons. */
export function EndGame({ network, game, onPlayOn, onNew, onClose }: { network: Network; game: RailGameState; onPlayOn: () => void; onNew: () => void; onClose: () => void }) {
  const table = standings(game);
  const rank = playerRank(game);
  const name = game.player?.name ?? 'You';
  return (
    <div className="modal-back" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal end-game" role="dialog" aria-modal="true" aria-labelledby="end-title">
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
        <p className="label">{game.ruined ? `A bankruptcy, ${game.year}` : game.shot || game.died ? 'An obituary' : game.fled ? `A flight abroad, ${game.year}` : `The scenario ends, ${MONTH_NAMES[game.month - 1]} ${game.year}`}</p>
        <h2 id="end-title">{verdict(game)}</h2>
        <p>
          {game.ruined
            ? `${name} is declared a bankrupt. Overdrawn, with nothing left to sell and no banker who would lend, the career ends in the debtors' court.`
            : game.fled
            ? `${name} has fled the country, out of reach of the courts. The fortune taken abroad comes to ${formatDollars(table.find((s) => s.player)!.worth)}, ${ORDINAL[rank - 1] ?? `number ${rank}`} of ${table.length} among the railroad barons.`
            : game.shot || game.died
            ? `${name} is dead${game.died ? ', with no heir' : ''}. The estate is valued at ${formatDollars(table.find((s) => s.player)!.worth)}, ${ORDINAL[rank - 1] ?? `number ${rank}`} among the barons of the day.`
            : `${name} finishes ${ORDINAL[rank - 1] ?? `number ${rank}`} of ${table.length} among the railroad barons, with a fortune of ${formatDollars(table.find((s) => s.player)!.worth)}.`}
        </p>
        {lastDays(game).map((t) => <p key={t}>{t}</p>)}
        <h3>The Career</h3>
        <dl className="exploits">
          {exploits(game).map((e) => (
            <div key={e.label}><dt>{e.label}</dt><dd>{e.value}</dd></div>
          ))}
        </dl>
        <h3>The Barons</h3>
        <table className="standings">
          <thead>
            <tr><th scope="col">#</th><th scope="col">Baron</th><th scope="col" className="num">Fortune</th><th scope="col" className="num">Roads</th><th scope="col" className="num">Miles</th></tr>
          </thead>
          <tbody>
            {table.map((s, i) => (
              <tr key={s.id} className={s.player ? 'you' : ''}>
                <td>{i + 1}</td>
                <td><Swatch color={s.player ? playerColor() : baronColor(network, s.id)} /> {s.player ? `${s.name} (you)` : s.name}{s.gone ? <span className="quiet small"> · out of the game</span> : null}</td>
                <td className="num">{formatDollars(s.worth)}</td>
                <td className="num">{s.roads}</td>
                <td className="num">{s.miles.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="modal-actions">
          {!game.shot && !game.died && !game.fled && !game.ruined && <button className="primary" onClick={onPlayOn}>Play on</button>}
          <button className="secondary" onClick={onNew}>Start a new game</button>
          <button className="link" onClick={onClose}>Look over the board</button>
        </div>
        {!game.shot && !game.died && !game.fled && !game.ruined && <p className="quiet small">{game.year < getRailScenario(game.scenarioId).endYear && !game.sandbox ? `History goes on to ${MONTH_NAMES[(getRailScenario(game.scenarioId).endMonth ?? 12) - 1]} ${getRailScenario(game.scenarioId).endYear}, and you may play on${saleVerdict(game)?.lasts ? '' : ' with what the state has left you'}.` : 'Playing on keeps the same game going past the end of the scenario. History has run out by then, so events are of your own making.'}</p>}
      </div>
    </div>
  );
}
