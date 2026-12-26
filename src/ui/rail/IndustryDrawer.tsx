import { Help, Icon, IconButton } from './Icons';
import { CompanyList } from './CompanyList';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollarsCompact } from '../format';
import { FoundCompany, ShellDesk } from './ShellPanel';
import { FoundWorks, IndustryWorksDesk, WorksGlyph } from './IndustryDesk';
import { worksLabel, worksOf, type WorksKind } from '../../sim/rail/industry';
import { KIND_SPECS, linesOf, type LineKind } from '../../sim/rail/shipping';
import { FoundLine, LineDesk, LineGlyph } from './ShippingDesk';
import { TradeSizeBar } from './TradeSize';
import { AbroadDesk, LightDesk, showsAbroad, showsLight } from './VenturesPanel';
import { abroadWorth } from '../../sim/rail/abroad';
import { isJapan } from '../../sim/rail/era';
import { lightLines } from '../../sim/rail/lightRailways';
import { companiesOf, companyOf, hasCompanies, worksIn } from '../../sim/rail/worksCompany';

/** What the Industry drawer has open: the list of every company, one of yours by its number, or the form to found one. */
export interface IndustryPick {
  company?: 'list' | 'shell' | 'new' | 'light' | 'abroad' | `works:${number}` | `line:${number}`;
  /** Which company the founding form is for. */
  found?: 'works' | 'shell' | 'line';
  /** The kind of works being founded. */
  kind?: WorksKind;
  /** The kind of shipping line being founded. */
  lineKind?: LineKind;
  /** The town picked for a new works, or the home port of a new line. */
  city: string;
}

export const NO_INDUSTRY: IndustryPick = { city: '' };

/** The company the drawer shows: the one picked if it still stands, else the list of them all. */
export function industryCompany(game: RailGameState, pick: IndustryPick): NonNullable<IndustryPick['company']> {
  const works = worksOf(game);
  const c = pick.company;
  if (c === 'new' && !game.finished) return 'new';
  if ((c === 'light' && showsLight(game)) || (c === 'abroad' && showsAbroad(game))) return c;
  if (c === 'shell' && game.shell) return 'shell';
  if (c?.startsWith('works:') && works.some((w) => `works:${w.id}` === c)) return c;
  if (c?.startsWith('line:') && linesOf(game).some((l) => `line:${l.id}` === c)) return c;
  return 'list';
}

/** Whether a click on a city should pick the site of a new works instead of opening the city. */
export function picksSite(game: RailGameState, pick: IndustryPick): boolean {
  const company = industryCompany(game, pick);
  if (company !== 'new') return company === 'light' && !game.finished;
  const found = pick.found ?? 'works';
  return (found === 'works' && !!pick.kind) || (found === 'line' && !!pick.lineKind);
}

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  pick: IndustryPick;
  setPick: (p: IndustryPick) => void;
  onCity?: (id: string) => void;
}

/** Every company other than a railroad, the pages of those that are yours, and the form to found another. */
export function IndustryDrawer({ network, game, act, pick, setPick, onCity }: Props) {
  const shell = game.shell;
  const works = worksOf(game);
  const lines = linesOf(game);
  const light = lightLines(game);
  const companies = companiesOf(game);
  const company = industryCompany(game, pick);
  const openWorks = company.startsWith('works:') ? works.find((w) => `works:${w.id}` === company) : undefined;
  const openLine = company.startsWith('line:') ? lines.find((l) => `line:${l.id}` === company) : undefined;
  const found = pick.found ?? 'works';
  const open = (c: NonNullable<IndustryPick['company']>) => setPick({ ...pick, company: c, ...(c === 'new' || c === 'light' ? { city: '' } : {}) });
  if (company === 'list') {
    return (
      <section className="panel industry share-panel company-list fill-panel">
        <div className="panel-head">
          <h2>Industry<Help topic="industry" /></h2>
          {!game.finished && <IconButton icon="industry" text="Found a company" label="Found a company" tip="Works, a shipping line or a construction company of your own" onClick={() => open('new')} />}
          {hasCompanies(game.scenarioId) && !game.finished && <TradeSizeBar unit="Lots" />}
        </div>
        <CompanyList game={game} act={act} open={open} onCity={onCity} />
      </section>
    );
  }
  return (
    <section className="panel industry">
      <div className="panel-head">
        <h2>Industry<Help topic="industry" /></h2>
        <IconButton icon="ledger" text="All companies" label="All companies" tip="Every company on the map but the railroads" onClick={() => open('list')} />
      </div>
      <ul className="plain company-cards" role="radiogroup" aria-label="Your companies">
        {shell && (
          <li role="none">
            <button type="button" role="radio" aria-checked={company === 'shell'} className={`company-card${company === 'shell' ? ' active' : ''}${shell.exposed ? ' down' : ''}`} onClick={() => open('shell')}>
              <span className="company-name"><Icon name="shovel" size={13} />{shell.name}</span>
              <span className={`company-meta${!shell.exposed && shell.exposure >= 4 ? ' down' : ''}`}>{shell.exposed ? 'Exposed' : `Construction · paid you ${formatDollarsCompact(shell.paid ?? shell.profits)}`}</span>
            </button>
          </li>
        )}
        {companies.map((c) => {
          const inside = worksIn(game, c.id);
          const first = inside[0];
          if (!first) return null;
          const on = inside.some((w) => company === `works:${w.id}`);
          const last = c.books.at(-1);
          const struck = inside.some((w) => w.strike);
          return (
            <li key={`co-${c.id}`} role="none">
              <button type="button" role="radio" aria-checked={on} className={`company-card works-card${on ? ' active' : ''}${struck || c.treasury < 0 ? ' down' : ''}`} onClick={() => open(`works:${first.id}`)}
                data-tip={inside.map((w) => `${inside.length > 1 ? '• ' : ''}${w.name}, ${worksLabel(w.kind, game.year, game.scenarioId, w.plant).toLowerCase()} at ${network.cities.get(w.city)?.name ?? w.city}`).join('\n')}>
                <span className="company-name"><WorksGlyph kind={first.kind} size={13} />{c.name}</span>
                <span className={`company-meta${last && last.net < 0 ? ' down' : ''}`}>{inside.length > 1 ? `${inside.length} works · ` : ''}{struck ? 'On strike' : last ? `${last.net < 0 ? '' : '+'}${formatDollarsCompact(last.net)} last month` : `Opens in ${first.building} mo`}</span>
              </button>
            </li>
          );
        })}
        {works.filter((w) => !companyOf(game, w)).map((w) => {
          const on = company === `works:${w.id}`;
          const last = w.books.at(-1);
          return (
            <li key={`works-${w.id}`} role="none">
              <button type="button" role="radio" aria-checked={on} className={`company-card works-card${on ? ' active' : ''}${w.strike ? ' down' : ''}`} onClick={() => open(`works:${w.id}`)}
                data-tip={`${w.name}, ${worksLabel(w.kind, game.year, game.scenarioId, w.plant).toLowerCase()} at ${network.cities.get(w.city)?.name ?? w.city}`}>
                <span className="company-name"><WorksGlyph kind={w.kind} size={13} />{w.name}</span>
                <span className={`company-meta${last && last.net < 0 ? ' down' : ''}`}>{w.building > 0 ? `Opens in ${w.building} mo` : w.strike ? 'On strike' : last ? `${last.net < 0 ? '' : '+'}${formatDollarsCompact(last.net)} last month` : 'Open'}</span>
              </button>
            </li>
          );
        })}
        {lines.map((l) => {
          const on = company === `line:${l.id}`;
          const last = l.books.at(-1);
          const owes = l.treasury < 0;
          return (
            <li key={`line-${l.id}`} role="none">
              <button type="button" role="radio" aria-checked={on} className={`company-card works-card${on ? ' active' : ''}${owes ? ' down' : ''}`} onClick={() => open(`line:${l.id}`)}
                data-tip={`${l.name}, ${KIND_SPECS[l.kind].label.toLowerCase()} from ${network.cities.get(l.home)?.name ?? l.home}`}>
                <span className="company-name"><LineGlyph kind={l.kind} size={13} />{l.name}</span>
                <span className={`company-meta${last && last.net < 0 ? ' down' : ''}`}>{!last ? `${l.fleet.length} on order` : `${last.net < 0 ? '' : '+'}${formatDollarsCompact(last.net)} last month`}</span>
              </button>
            </li>
          );
        })}
        {showsLight(game) && (
          <li role="none">
            <button type="button" role="radio" aria-checked={company === 'light'} className={`company-card${company === 'light' ? ' active' : ''}`} onClick={() => open('light')}>
              <span className="company-name"><Icon name="railcar" size={13} />Light railways</span>
              <span className="company-meta">{light.length ? `${light.reduce((s, l) => s + l.miles, 0)} miles, +${formatDollarsCompact(light.reduce((s, l) => s + (l.last ?? 0), 0))} last month` : 'None yet'}</span>
            </button>
          </li>
        )}
        {showsAbroad(game) && (
          <li role="none">
            <button type="button" role="radio" aria-checked={company === 'abroad'} className={`company-card${company === 'abroad' ? ' active' : ''}`} onClick={() => open('abroad')}>
              <span className="company-name"><Icon name="map" size={13} />{isJapan(game.scenarioId) ? 'The empire\'s railroads' : 'Railroads abroad'}</span>
              <span className="company-meta">{game.germany?.abroad?.open ? 'The Sultan waits' : abroadWorth(game) > 0 ? formatDollarsCompact(abroadWorth(game)) : 'None held'}</span>
            </button>
          </li>
        )}
        {!game.finished && (
          <li role="none">
            <button type="button" role="radio" aria-checked={company === 'new'} className={`company-card found-card${company === 'new' ? ' active' : ''}`} onClick={() => open('new')}>
              <span className="company-name">+ Found a company</span>
              <span className="company-meta">Works, ships or a builder</span>
            </button>
          </li>
        )}
      </ul>
      {company === 'shell' ? <ShellDesk game={game} act={act} />
        : openWorks ? <IndustryWorksDesk network={network} game={game} act={act} works={openWorks} open={(id) => open(`works:${id}`)} />
        : openLine ? <LineDesk key={openLine.id} network={network} game={game} act={act} line={openLine} />
        : company === 'light' ? <LightDesk network={network} game={game} act={act} city={pick.city} setCity={(city) => setPick({ ...pick, company: 'light', city })} />
        : company === 'abroad' ? <AbroadDesk game={game} act={act} />
        : (
          <>
            <div className="segmented found-which" role="tablist" aria-label="Kind of company">
              <button type="button" role="tab" aria-selected={found === 'works'} className={found === 'works' ? 'active' : ''} onClick={() => setPick({ ...pick, company: 'new', found: 'works', city: '' })}>Industrial works</button>
              <button type="button" role="tab" aria-selected={found === 'line'} className={found === 'line' ? 'active' : ''} onClick={() => setPick({ ...pick, company: 'new', found: 'line', city: '' })}>Shipping line</button>
              <button type="button" role="tab" aria-selected={found === 'shell'} className={found === 'shell' ? 'active' : ''} onClick={() => setPick({ ...pick, company: 'new', found: 'shell' })}>Construction company</button>
            </div>
            {found === 'shell' ? <FoundCompany game={game} act={act} onFounded={() => open('shell')} />
              : found === 'line' ? <FoundLine network={network} game={game} act={act} kind={pick.lineKind} setKind={(lineKind) => setPick({ ...pick, company: 'new', lineKind, city: '' })} home={pick.city} setHome={(city) => setPick({ ...pick, company: 'new', city })}
                onFounded={() => setPick({ ...pick, company: `line:${game.nextLine ?? 1}`, city: '' })} />
              : <FoundWorks network={network} game={game} act={act} kind={pick.kind} setKind={(kind) => setPick({ ...pick, company: 'new', kind })} city={pick.city} setCity={(city) => setPick({ ...pick, company: 'new', city })}
                onFounded={() => setPick({ ...pick, company: `works:${game.nextWorks ?? 1}`, city: '' })} />}
          </>
        )}
    </section>
  );
}
