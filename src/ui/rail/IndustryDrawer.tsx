import { Help, Icon } from './Icons';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollarsCompact } from '../format';
import { FoundCompany, ShellDesk } from './ShellPanel';
import { FoundWorks, IndustryWorksDesk, WorksGlyph } from './IndustryDesk';
import { worksLabel, worksOf, type WorksKind } from '../../sim/rail/industry';

/** What the Industry drawer has open: your construction company, a works by its number, or the form to found one. */
export interface IndustryPick {
  company?: 'shell' | 'new' | `works:${number}`;
  /** Which company the founding form is for. */
  found?: 'works' | 'shell';
  /** The kind of works being founded. */
  kind?: WorksKind;
  /** The town picked for a new works. */
  city: string;
}

export const NO_INDUSTRY: IndustryPick = { city: '' };

/** The company the drawer shows: the one picked if it still stands, else the first you own, else the founding form. */
export function industryCompany(game: RailGameState, pick: IndustryPick): NonNullable<IndustryPick['company']> {
  const works = worksOf(game);
  const c = pick.company;
  if (c === 'new') return 'new';
  if (c === 'shell' && game.shell) return 'shell';
  if (c?.startsWith('works:') && works.some((w) => `works:${w.id}` === c)) return c;
  if (game.shell) return 'shell';
  if (works[0]) return `works:${works[0].id}`;
  return 'new';
}

/** Whether a click on a city should pick the site of a new works instead of opening the city. */
export function picksSite(game: RailGameState, pick: IndustryPick): boolean {
  return !game.finished && industryCompany(game, pick) === 'new' && (pick.found ?? 'works') === 'works' && !!pick.kind;
}

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  pick: IndustryPick;
  setPick: (p: IndustryPick) => void;
}

/** Your companies other than railroads: the construction company and your works, and the form to found another. */
export function IndustryDrawer({ network, game, act, pick, setPick }: Props) {
  const shell = game.shell;
  const works = worksOf(game);
  const company = game.finished && industryCompany(game, pick) === 'new' && (shell || works.length) ? industryCompany(game, { ...pick, company: undefined }) : industryCompany(game, pick);
  const openWorks = company.startsWith('works:') ? works.find((w) => `works:${w.id}` === company) : undefined;
  const found = pick.found ?? 'works';
  const open = (c: NonNullable<IndustryPick['company']>) => setPick({ ...pick, company: c, ...(c === 'new' ? { city: '' } : {}) });
  return (
    <section className="panel industry">
      <div className="panel-head">
        <h2>Industry<Help topic="industry" /></h2>
      </div>
      {(shell || works.length > 0 || !game.finished) && (
        <ul className="plain company-cards" role="radiogroup" aria-label="Your companies">
          {shell && (
            <li>
              <button type="button" role="radio" aria-checked={company === 'shell'} className={`company-card${company === 'shell' ? ' active' : ''}${shell.exposed ? ' down' : ''}`} onClick={() => open('shell')}>
                <span className="company-name"><Icon name="shovel" size={13} />{shell.name}</span>
                <span className={`company-meta${!shell.exposed && shell.exposure >= 4 ? ' down' : ''}`}>{shell.exposed ? 'Exposed' : `Construction · paid you ${formatDollarsCompact(shell.paid ?? shell.profits)}`}</span>
              </button>
            </li>
          )}
          {works.map((w) => {
            const on = company === `works:${w.id}`;
            const last = w.books.at(-1);
            return (
              <li key={`works-${w.id}`}>
                <button type="button" role="radio" aria-checked={on} className={`company-card works-card${on ? ' active' : ''}${w.strike ? ' down' : ''}`} onClick={() => open(`works:${w.id}`)}
                  data-tip={`${w.name}: ${worksLabel(w.kind, game.year, game.scenarioId).toLowerCase()} at ${network.cities.get(w.city)?.name ?? w.city}`}>
                  <span className="company-name"><WorksGlyph kind={w.kind} size={13} />{w.name}</span>
                  <span className={`company-meta${last && last.net < 0 ? ' down' : ''}`}>{w.building > 0 ? `Opens in ${w.building} mo` : w.strike ? 'On strike' : last ? `${last.net < 0 ? '' : '+'}${formatDollarsCompact(last.net)} last month` : 'Open'}</span>
                </button>
              </li>
            );
          })}
          {!game.finished && (
            <li>
              <button type="button" role="radio" aria-checked={company === 'new'} className={`company-card found-card${company === 'new' ? ' active' : ''}`} onClick={() => open('new')}>
                <span className="company-name">+ Found a company</span>
                <span className="company-meta">Works or a builder</span>
              </button>
            </li>
          )}
        </ul>
      )}
      {company === 'shell' ? <ShellDesk game={game} act={act} />
        : openWorks ? <IndustryWorksDesk network={network} game={game} act={act} works={openWorks} />
        : game.finished ? <p className="quiet small">You founded no company of your own.</p>
        : (
          <>
            <div className="segmented found-which" role="tablist" aria-label="Kind of company">
              <button type="button" role="tab" aria-selected={found === 'works'} className={found === 'works' ? 'active' : ''} onClick={() => setPick({ ...pick, company: 'new', found: 'works' })}>Industrial works</button>
              <button type="button" role="tab" aria-selected={found === 'shell'} className={found === 'shell' ? 'active' : ''} onClick={() => setPick({ ...pick, company: 'new', found: 'shell' })}>Construction company</button>
            </div>
            {found === 'shell' ? <FoundCompany game={game} act={act} onFounded={() => open('shell')} />
              : <FoundWorks network={network} game={game} act={act} kind={pick.kind} setKind={(kind) => setPick({ ...pick, company: 'new', kind })} city={pick.city} setCity={(city) => setPick({ ...pick, company: 'new', city })}
                onFounded={() => setPick({ ...pick, company: `works:${game.nextWorks ?? 1}`, city: '' })} />}
          </>
        )}
    </section>
  );
}
